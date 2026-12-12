import { describe, expect, it } from 'vitest';

import type { Booking } from '../../../src/generated/prisma/client.js';
import { tokenFor } from '../../helpers/auth.js';
import { bookingsOf, getMyBookings, storedBooking } from '../../helpers/bookings.js';
import { useTestDatabase } from '../../helpers/database.js';
import { deleteEvent, eventOf, expectUntouched, storedEvent } from '../../helpers/events.js';
import { createBooking, createEvent, createUser } from '../../helpers/factories.js';
import { failureOf } from '../../helpers/response.js';

useTestDatabase();

/**
 * The event-cancellation cascade (`specs/05-bookings.md`, Event cancellation cascade, and
 * `specs/03-events.md`, Cancel — logical delete).
 *
 * Withdrawing an event withdraws what was sold for it: every booking still `CONFIRMED` becomes
 * `CANCELLED` with its tickets, its price and the moment it was booked untouched, while no seat is
 * returned — the event is no longer bookable at all, so there is nothing to give back
 * (`specs/01-data-model.md`, Seat accounting model). The suite drives the real app over HTTP and
 * seeds through the factory, so a case about the cascade never depends on
 * `POST /api/events/:id/book` working; the call it makes and the rows it reads come from the event
 * and booking helpers.
 *
 * Three subjects deliberately belong to other suites. The event's own status change, its stamp and
 * the seats it leaves alone are `events/cancel.test.ts`'s, which owns `DELETE /api/events/:id`.
 * Cancelling a booking by its owner is `bookings/cancel.test.ts`'s, and this suite never calls that
 * endpoint. The guard's malformed or expired token is `authorization.test.ts`'s.
 */

/**
 * How much slack a cascade's stamp is allowed either side of the request.
 *
 * The window is read by this process while the stamp is written by PostgreSQL, so a few seconds
 * absorb any clock difference between the two instead of making the case flaky. What the case still
 * proves is that the instant is the moment of cancellation: not `bookedAt`, and not whatever an
 * earlier request wrote.
 */
const STAMP_MARGIN_MS = 5_000;

/** A start date comfortably in the past: the event is over, and withdrawing it still cascades. */
const STARTED = new Date('2020-01-01T00:00:00.000Z');

/**
 * Asserts the booking a request must not have touched still holds every field the last write left.
 *
 * `status` and `cancelledAt` are the witnesses that matter most: a cascade that reached a booking
 * it had to leave alone would have moved one of them, and `updatedAt` is what proves no write
 * reached the row at all — which is how a second cascade is told apart from a first.
 */
async function expectBookingUntouched(id: string, before: Booking): Promise<void> {
  const after = await storedBooking(id);

  expect(after.userId).toBe(before.userId);
  expect(after.eventId).toBe(before.eventId);
  expect(after.tickets).toBe(before.tickets);
  expect(after.totalPrice.toFixed(2)).toBe(before.totalPrice.toFixed(2));
  expect(after.bookedAt).toEqual(before.bookedAt);
  expect(after.status).toBe(before.status);
  expect(after.cancelledAt).toEqual(before.cancelledAt);
  expect(after.updatedAt).toEqual(before.updatedAt);
}

describe('DELETE /api/events/:id — the booking cascade', () => {
  it('cancels every confirmed booking of the event', async () => {
    const first = await createUser('first@example.test');
    const second = await createUser('second@example.test');
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 5 });

    const held = await createBooking(first.id, event.id, 3);
    const small = await createBooking(second.id, event.id, 2);

    const response = await deleteEvent(event.id);

    expect(response.status).toBe(200);
    expect(eventOf(response).status).toBe('CANCELLED');

    // Both owners' bookings go, so the cascade belongs to the event rather than to a caller.
    expect((await storedBooking(held.id)).status).toBe('CANCELLED');
    expect((await storedBooking(small.id)).status).toBe('CANCELLED');
  });

  it('keeps each booking the tickets, price and moment it was made with', async () => {
    const user = await createUser();
    const event = await createEvent({ ticketPrice: '1250.50', totalSeats: 10, seatsAvailable: 5 });

    const held = await createBooking(user.id, event.id, 3, { totalPrice: '3751.50' });
    const small = await createBooking(user.id, event.id, 2, { totalPrice: '2501.00' });

    const response = await deleteEvent(event.id);

    expect(response.status).toBe(200);

    const afterHeld = await storedBooking(held.id);
    const afterSmall = await storedBooking(small.id);

    // The status is asserted first: a booking left confirmed should fail on the line the case is
    // about, not on the snapshot it keeps either way.
    expect(afterHeld.status).toBe('CANCELLED');
    expect(afterHeld.tickets).toBe(3);
    expect(afterHeld.totalPrice.toFixed(2)).toBe('3751.50');
    expect(afterHeld.bookedAt).toEqual(held.bookedAt);
    expect(afterHeld.userId).toBe(user.id);

    expect(afterSmall.status).toBe('CANCELLED');
    expect(afterSmall.tickets).toBe(2);
    expect(afterSmall.totalPrice.toFixed(2)).toBe('2501.00');
    expect(afterSmall.bookedAt).toEqual(small.bookedAt);
  });

  it('returns no seats for the bookings it cancels', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 4 });

    const held = await createBooking(user.id, event.id, 6);

    const response = await deleteEvent(event.id);

    expect(response.status).toBe(200);

    const booking = await storedBooking(held.id);
    const cancelled = eventOf(response);
    const stored = await storedEvent(event.id);

    // `specs/05` returns no seats with the cascade, so the six the booking held stay given up: the
    // event is no longer bookable at all, which is what makes those seats meaningless.
    expect(booking.status).toBe('CANCELLED');
    expect(cancelled.totalSeats).toBe(10);
    expect(cancelled.seatsAvailable).toBe(4);
    expect(stored.totalSeats).toBe(10);
    expect(stored.seatsAvailable).toBe(4);
  });

  it('leaves the bookings of other events alone', async () => {
    const user = await createUser();
    const withdrawn = await createEvent({ totalSeats: 10, seatsAvailable: 7 });
    const untouched = await createEvent({
      eventCode: 'WINTER-JAZZ-2027',
      totalSeats: 10,
      seatsAvailable: 7,
    });

    const here = await createBooking(user.id, withdrawn.id, 3);
    const elsewhere = await createBooking(user.id, untouched.id, 3);

    const response = await deleteEvent(withdrawn.id);

    expect(response.status).toBe(200);

    // The booking that must move is asserted first: a case that only states what survived would
    // pass before the cascade exists.
    expect((await storedBooking(here.id)).status).toBe('CANCELLED');
    await expectBookingUntouched(elsewhere.id, elsewhere);
    await expectUntouched(untouched.id, untouched);
  });

  it('leaves a booking its owner already cancelled alone', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 5 });

    const held = await createBooking(user.id, event.id, 3);
    const withdrawn = await createBooking(user.id, event.id, 2, { status: 'CANCELLED' });
    const beforeWithdrawn = await storedBooking(withdrawn.id);

    const response = await deleteEvent(event.id);

    expect(response.status).toBe(200);
    expect((await storedBooking(held.id)).status).toBe('CANCELLED');

    // Only a booking still `CONFIRMED` is the cascade's to cancel, so one its owner had already
    // withdrawn keeps its own stamp — the same guard a single cancellation carries.
    await expectBookingUntouched(withdrawn.id, beforeWithdrawn);
  });

  it('shows the cascaded bookings cancelled in each owner’s list', async () => {
    const first = await createUser('first@example.test');
    const second = await createUser('second@example.test');
    const event = await createEvent({ ticketPrice: '1250.50', totalSeats: 10, seatsAvailable: 5 });

    await createBooking(first.id, event.id, 3, { totalPrice: '3751.50' });
    await createBooking(second.id, event.id, 2, { totalPrice: '2501.00' });

    const response = await deleteEvent(event.id);

    expect(response.status).toBe(200);

    const mine = await getMyBookings(tokenFor('USER', first.id));
    const theirs = await getMyBookings(tokenFor('USER', second.id));

    expect(mine.status).toBe(200);
    expect(theirs.status).toBe(200);

    const [held] = bookingsOf(mine);
    const [small] = bookingsOf(theirs);

    // The spec's edge case verbatim: the booking appears cancelled to its owner with its price and
    // ticket count intact, rather than disappearing from the history.
    expect(held.status).toBe('CANCELLED');
    expect(held.tickets).toBe(3);
    expect(held.totalPrice).toBe(3751.5);

    expect(small.status).toBe('CANCELLED');
    expect(small.tickets).toBe(2);
    expect(small.totalPrice).toBe(2501);
  });

  it('stamps the cascade inside the request’s own window', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 7 });
    const held = await createBooking(user.id, event.id, 3);

    const before = Date.now();
    const response = await deleteEvent(event.id);
    const after = Date.now();

    expect(response.status).toBe(200);

    const stored = await storedBooking(held.id);

    // Asserted before the stamp is read: a cascade that forgot to stamp it should fail on this
    // line, not on an invalid date a line later.
    expect(stored.cancelledAt).not.toBeNull();

    const stampedAt = stored.cancelledAt?.getTime() ?? 0;

    expect(stored.status).toBe('CANCELLED');
    expect(stampedAt).toBeGreaterThanOrEqual(held.bookedAt.getTime());
    expect(stampedAt).toBeGreaterThanOrEqual(before - STAMP_MARGIN_MS);
    expect(stampedAt).toBeLessThanOrEqual(after + STAMP_MARGIN_MS);
  });

  it('refuses a second cancellation and leaves the bookings cancelled', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 7 });
    const held = await createBooking(user.id, event.id, 3);

    const first = await deleteEvent(event.id);

    expect(first.status).toBe(200);

    const afterFirst = await storedEvent(event.id);
    const cancelled = await storedBooking(held.id);

    expect(cancelled.status).toBe('CANCELLED');

    const second = await deleteEvent(event.id);

    expect(second.status).toBe(409);
    expect(failureOf(second).error.code).toBe('EVENT_CANCELLED');
    expect(second.body).not.toHaveProperty('data');

    // A refused cancellation changes nothing (`specs/00` rule 2) — the booking's stamp included,
    // so the second attempt cannot have cascaded a second time.
    await expectUntouched(event.id, afterFirst);
    await expectBookingUntouched(held.id, cancelled);
  });

  it('cascades nothing when the cancellation is refused', async () => {
    const user = await createUser();
    const refused = await createEvent({ totalSeats: 10, seatsAvailable: 7 });
    const accepted = await createEvent({
      eventCode: 'WINTER-JAZZ-2027',
      totalSeats: 10,
      seatsAvailable: 7,
    });

    const held = await createBooking(user.id, refused.id, 3);
    const cascaded = await createBooking(user.id, accepted.id, 3);

    const response = await deleteEvent(refused.id, tokenFor('USER', user.id));

    expect(response.status).toBe(403);
    expect(failureOf(response).error.code).toBe('FORBIDDEN');
    expect(response.body).not.toHaveProperty('data');
    await expectBookingUntouched(held.id, held);
    await expectUntouched(refused.id, refused);

    // The admin's cancellation of another event belongs to this case: a refusal alone passes before
    // the cascade exists, so the pair is what makes the assertions above mean something.
    const success = await deleteEvent(accepted.id);

    expect(success.status).toBe(200);
    expect((await storedBooking(cascaded.id)).status).toBe('CANCELLED');
  });

  it('cancels the bookings of an event that has already started', async () => {
    const user = await createUser();
    const event = await createEvent({ eventCode: 'STARTED', startsAt: STARTED });
    const held = await createBooking(user.id, event.id, 2);

    // `specs/03` lets an event that has started be withdrawn, and its owner can no longer cancel
    // the booking once it has (`specs/05`, business rule 5) — so the cascade is the only path such
    // a booking has to `CANCELLED` (`specs/01-data-model.md`, Status lifecycles).
    const response = await deleteEvent(event.id);

    expect(response.status).toBe(200);
    expect(eventOf(response).status).toBe('CANCELLED');
    expect((await storedBooking(held.id)).status).toBe('CANCELLED');
  });
});
