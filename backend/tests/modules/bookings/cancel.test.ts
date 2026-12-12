import { describe, expect, it } from 'vitest';

import type { Booking } from '../../../src/generated/prisma/client.js';
import { tokenFor } from '../../helpers/auth.js';
import {
  BOOKING_EVENT_FIELDS,
  BOOKING_FIELDS,
  bookingOf,
  cancelBooking,
  storedBooking,
} from '../../helpers/bookings.js';
import { useTestDatabase } from '../../helpers/database.js';
import { expectUntouched, storedEvent, UNKNOWN_ID } from '../../helpers/events.js';
import { createBooking, createEvent, createUser } from '../../helpers/factories.js';
import { failureOf, invalidFieldsOf } from '../../helpers/response.js';

useTestDatabase();

/**
 * `POST /api/bookings/:id/cancel` (`specs/05-bookings.md`, Cancellation).
 *
 * This suite owns the whole rule: only the user who made the booking may cancel it, only while it
 * is still `CONFIRMED`, and only while its event has not started — and the cancellation marks the
 * row `CANCELLED`, stamps `cancelledAt` and returns exactly the tickets it held to
 * `seatsAvailable`, with `totalSeats` untouched. The suite drives the real app over HTTP and seeds
 * through the factory, so a case about cancellation never depends on
 * `POST /api/events/:id/book` working; the call it makes and the contract it answers with come from
 * `helpers/bookings.ts`.
 *
 * Four subjects deliberately belong elsewhere. The cascade that turns an event's confirmed bookings
 * cancelled is asserted where the event is cancelled (`specs/05`, Event cancellation cascade), so
 * no case here seeds a confirmed booking on a cancelled event — `specs/05` gives this endpoint no
 * `EVENT_CANCELLED` refusal at all. The guard's own behaviour with a malformed or expired token is
 * `authorization.test.ts`'s, and the request that carries no token at all is pinned here, as it is
 * in `book.test.ts` and `my-bookings.test.ts` for their endpoints. Cancelling an event, and the
 * seats it deliberately leaves alone, is `events/cancel.test.ts`'s. The endpoint takes no body, so
 * no case states one, as in the event cancel suite.
 */

/** A start date comfortably in the past: the event is over, so its bookings cannot be cancelled. */
const STARTED = new Date('2020-01-01T00:00:00.000Z');

/**
 * How far before "now" the near-boundary event started.
 *
 * An event starting exactly now cannot be pinned from outside the request — the server reads its
 * own clock while answering — so the boundary is approached from a few seconds away instead, as
 * the booking suites do. Seeding and one request take milliseconds, so no slow test crosses that
 * margin.
 */
const BOUNDARY_MARGIN_MS = 5_000;

/**
 * How much slack the cancellation stamp is allowed either side of the request.
 *
 * The window is read by this process while the stamp is written by PostgreSQL, so a few seconds
 * absorb any clock difference between the two instead of making the case flaky. What the case still
 * proves is that the instant is the moment of cancellation: not `bookedAt`, and not whatever an
 * earlier request wrote.
 */
const STAMP_MARGIN_MS = 5_000;

/**
 * Asserts the booking a refused request named still holds every field the last write left behind.
 *
 * `status` and `cancelledAt` are the witnesses that matter most: a refusal that cancelled
 * anything would have moved one of them. `tickets` and `totalPrice` are checked because the
 * snapshot rule (`specs/05`, business rule 3) has to survive a refusal too, and `updatedAt` is
 * what proves no write reached the row at all.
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

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels the booking and answers 200 with it', async () => {
    const user = await createUser();
    const event = await createEvent({
      eventCode: 'SUMMER-BEATS-2027',
      ticketPrice: '1250.50',
      totalSeats: 40,
      seatsAvailable: 37,
    });
    const booked = await createBooking(user.id, event.id, 3, { totalPrice: '3751.50' });

    const before = Date.now();
    const response = await cancelBooking(booked.id, tokenFor('USER', user.id));
    const after = Date.now();

    expect(response.status).toBe(200);

    const booking = bookingOf(response);
    const stored = await storedBooking(booked.id);
    const afterCancel = await storedEvent(event.id);

    expect(booking.id).toBe(booked.id);
    expect(booking.tickets).toBe(3);
    expect(booking.totalPrice).toBe(3751.5);
    expect(booking.status).toBe('CANCELLED');
    expect(booking.userId).toBe(user.id);
    expect(booking.bookedAt).toBe(booked.bookedAt.toISOString());
    expect(booking.event.id).toBe(event.id);
    expect(booking.event.eventCode).toBe(event.eventCode);
    expect(booking.event.name).toBe(event.name);
    expect(booking.event.venue).toBe(event.venue);
    expect(booking.event.category).toBe(event.category);
    expect(booking.event.startsAt).toBe(event.startsAt.toISOString());

    expect(stored.status).toBe('CANCELLED');

    // Asserted before the stamp is read: a cancellation that forgot to stamp it should fail on this
    // line, not on an invalid date a line later.
    expect(stored.cancelledAt).not.toBeNull();

    const stampedAt = stored.cancelledAt?.getTime() ?? 0;

    expect(stampedAt).toBeGreaterThanOrEqual(booked.bookedAt.getTime());
    expect(stampedAt).toBeGreaterThanOrEqual(before - STAMP_MARGIN_MS);
    expect(stampedAt).toBeLessThanOrEqual(after + STAMP_MARGIN_MS);

    // The snapshot survives the cancellation (`specs/05`, business rule 3), and the event took back
    // exactly the three seats the booking held rather than all of its capacity.
    expect(stored.tickets).toBe(3);
    expect(stored.totalPrice.toFixed(2)).toBe('3751.50');
    expect(afterCancel.totalSeats).toBe(40);
    expect(afterCancel.seatsAvailable).toBe(40);
  });

  it('answers with the contract fields and nothing else', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 8, seatsAvailable: 5 });
    const booked = await createBooking(user.id, event.id, 2, { totalPrice: '2501.00' });

    const response = await cancelBooking(booked.id, tokenFor('USER', user.id));

    expect(response.status).toBe(200);

    const booking = bookingOf(response);

    expect(Object.keys(booking).sort()).toEqual(BOOKING_FIELDS);
    expect(Object.keys(booking.event).sort()).toEqual(BOOKING_EVENT_FIELDS);
    expect(booking.id).toBe(booked.id);
    expect(booking.status).toBe('CANCELLED');
    expect(booking.totalPrice).toBe(2501);
    expect(typeof booking.totalPrice).toBe('number');
  });

  it('returns exactly the tickets the booking held', async () => {
    const user = await createUser('caller@example.test');
    const other = await createUser('other@example.test');
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 4 });

    const booked = await createBooking(user.id, event.id, 3);

    await createBooking(other.id, event.id, 3);

    const response = await cancelBooking(booked.id, tokenFor('USER', user.id));

    expect(response.status).toBe(200);

    const afterCancel = await storedEvent(event.id);

    // The event had given up six seats to two bookings of three, so this cancellation returns three
    // of them — not the capacity, and not the seats the other booking is still holding.
    expect(afterCancel.totalSeats).toBe(10);
    expect(afterCancel.seatsAvailable).toBe(7);
  });

  it('refuses a caller who did not make the booking and returns no seats', async () => {
    const owner = await createUser('owner@example.test');
    const stranger = await createUser('stranger@example.test');
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 7 });
    const booked = await createBooking(owner.id, event.id, 3);

    const response = await cancelBooking(booked.id, tokenFor('USER', stranger.id));

    expect(response.status).toBe(403);
    expect(failureOf(response).error.code).toBe('FORBIDDEN');
    expect(response.body).not.toHaveProperty('data');
    await expectBookingUntouched(booked.id, booked);
    await expectUntouched(event.id, event);
  });

  it('refuses an admin who did not make the booking', async () => {
    const owner = await createUser('owner@example.test');
    const admin = await createUser('admin@example.test', 'ADMIN');
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 7 });
    const booked = await createBooking(owner.id, event.id, 3);

    // Being an admin is not a way around the rule: `specs/05` gives this endpoint to the booking's
    // owner, so a role the booking does not belong to is refused like any other caller.
    const response = await cancelBooking(booked.id, tokenFor('ADMIN', admin.id));

    expect(response.status).toBe(403);
    expect(failureOf(response).error.code).toBe('FORBIDDEN');
    expect(response.body).not.toHaveProperty('data');
    await expectBookingUntouched(booked.id, booked);
    await expectUntouched(event.id, event);
  });

  it('lets an admin cancel their own booking', async () => {
    const admin = await createUser('admin@example.test', 'ADMIN');
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 7 });
    const booked = await createBooking(admin.id, event.id, 3);

    const response = await cancelBooking(booked.id, tokenFor('ADMIN', admin.id));

    expect(response.status).toBe(200);
    expect(bookingOf(response).status).toBe('CANCELLED');
    expect((await storedEvent(event.id)).seatsAvailable).toBe(10);
  });

  it('refuses a second cancellation and changes nothing', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 7 });
    const booked = await createBooking(user.id, event.id, 3);
    const token = tokenFor('USER', user.id);

    const first = await cancelBooking(booked.id, token);

    expect(first.status).toBe(200);
    expect(bookingOf(first).status).toBe('CANCELLED');

    // Cancellation is terminal (`specs/05`, business rule 6), so the state the first call left —
    // the seats it returned included — is exactly what the second must leave behind.
    const cancelled = await storedBooking(booked.id);
    const afterFirst = await storedEvent(event.id);
    const second = await cancelBooking(booked.id, token);

    expect(second.status).toBe(409);
    expect(failureOf(second).error.code).toBe('BOOKING_ALREADY_CANCELLED');
    expect(second.body).not.toHaveProperty('data');
    await expectBookingUntouched(booked.id, cancelled);
    await expectUntouched(event.id, afterFirst);
  });

  it('refuses a booking whose event has already started', async () => {
    const user = await createUser();
    const event = await createEvent({ eventCode: 'STARTED', startsAt: STARTED });
    const booked = await createBooking(user.id, event.id, 2);

    const response = await cancelBooking(booked.id, tokenFor('USER', user.id));

    expect(response.status).toBe(409);
    expect(failureOf(response).error.code).toBe('EVENT_ALREADY_STARTED');
    expect(response.body).not.toHaveProperty('data');
    await expectBookingUntouched(booked.id, booked);
    await expectUntouched(event.id, event);
  });

  it('refuses a booking whose event started moments ago', async () => {
    const user = await createUser();
    const event = await createEvent({ startsAt: new Date(Date.now() - BOUNDARY_MARGIN_MS) });
    const booked = await createBooking(user.id, event.id, 2);

    const response = await cancelBooking(booked.id, tokenFor('USER', user.id));

    expect(response.status).toBe(409);
    expect(failureOf(response).error.code).toBe('EVENT_ALREADY_STARTED');
    expect(response.body).not.toHaveProperty('data');
    await expectBookingUntouched(booked.id, booked);
    await expectUntouched(event.id, event);
  });

  it('refuses an id that is not an identifier', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 7 });
    const booked = await createBooking(user.id, event.id, 3);

    // Bad input rather than a missing resource: the id is refused before anything is looked up
    // (`specs/00` rule 1), so the booking the caller meant is never reached.
    const response = await cancelBooking('not-a-uuid', tokenFor('USER', user.id));

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
    expect(invalidFieldsOf(response)).toContain('id');
    expect(response.body).not.toHaveProperty('data');
    await expectBookingUntouched(booked.id, booked);
    await expectUntouched(event.id, event);
  });

  it('tells the booking it knows apart from an id that names none', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 7 });
    const booked = await createBooking(user.id, event.id, 3);
    const token = tokenFor('USER', user.id);

    const cancelled = await cancelBooking(booked.id, token);

    expect(cancelled.status).toBe(200);
    expect(bookingOf(cancelled).status).toBe('CANCELLED');

    // The successful call belongs to this case: an unmounted route answers 404 on its own, so a
    // refusal alone would pass before the endpoint exists. It also leaves the cancelled row and the
    // seats the failed request below must not touch.
    const afterCancel = await storedBooking(booked.id);
    const afterSeats = await storedEvent(event.id);
    const unknown = await cancelBooking(UNKNOWN_ID, token);

    expect(unknown.status).toBe(404);
    expect(failureOf(unknown).error.code).toBe('NOT_FOUND');
    expect(unknown.body).not.toHaveProperty('data');
    await expectBookingUntouched(booked.id, afterCancel);
    await expectUntouched(event.id, afterSeats);
  });

  it('refuses a request with no token and changes nothing', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 7 });
    const booked = await createBooking(user.id, event.id, 3);

    const response = await cancelBooking(booked.id, null);

    expect(response.status).toBe(401);
    expect(failureOf(response).error.code).toBe('UNAUTHENTICATED');
    expect(response.body).not.toHaveProperty('data');
    await expectBookingUntouched(booked.id, booked);
    await expectUntouched(event.id, event);
  });
});
