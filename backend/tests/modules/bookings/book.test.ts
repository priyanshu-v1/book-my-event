import { describe, expect, it } from 'vitest';

import { tokenFor } from '../../helpers/auth.js';
import {
  BOOKING_EVENT_FIELDS,
  BOOKING_FIELDS,
  bookingCount,
  bookingOf,
  postBooking,
  storedBooking,
} from '../../helpers/bookings.js';
import { useTestDatabase } from '../../helpers/database.js';
import { expectUntouched, storedEvent } from '../../helpers/events.js';
import { createEvent, createUser } from '../../helpers/factories.js';
import { failureOf } from '../../helpers/response.js';

useTestDatabase();

/**
 * `POST /api/events/:id/book` (`specs/05-bookings.md`, Booking).
 *
 * This suite owns the booking that succeeds: the record it writes, the contract it answers with, and
 * the one seat counter it moves. The suite drives the real app over HTTP and seeds through the
 * factory rather than through `POST /api/events`, so a case about booking never depends on creation
 * working.
 *
 * Three subjects deliberately belong to other suites. The `tickets` field rules and the refusals they
 * share a task with — a count that is not a whole number of at least one, more tickets than remain,
 * a sold-out, unknown, started or cancelled event — are the next Red tasks' suites, so this one
 * states no refusal but the missing token. The price snapshot rule ("a booking keeps the price it was
 * sold at") is already owned by `update.test.ts`. The guard's own behaviour with a malformed or
 * expired token is owned by `authorization.test.ts`.
 */

/** `specs/01-data-model.md` makes the id a UUID, and Prisma generates the seventh version. */
const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/**
 * How much slack the `bookedAt` stamp is allowed either side of the request.
 *
 * The window is read by this process while the stamp is written by PostgreSQL, so a few seconds
 * absorb any clock difference between the two instead of making the case flaky. What the case still
 * proves is that the instant is the moment of the request — not the event's `createdAt`, and not
 * whatever a previous request wrote — which is what `specs/05` means by a server-set `bookedAt`.
 */
const STAMP_MARGIN_MS = 5_000;

describe('POST /api/events/:id/book', () => {
  it('books the tickets and answers 201 with the booking', async () => {
    const user = await createUser();
    const event = await createEvent({
      eventCode: 'SUMMER-BEATS-2027',
      ticketPrice: '1250.50',
      totalSeats: 40,
      seatsAvailable: 40,
    });

    const before = Date.now();
    const response = await postBooking(event.id, tokenFor('USER', user.id), { tickets: 3 });
    const after = Date.now();

    expect(response.status).toBe(201);

    const booking = bookingOf(response);
    const stored = await storedBooking(booking.id);
    const afterBooking = await storedEvent(event.id);

    expect(booking.id).toMatch(UUID_V7);
    expect(booking.id).toBe(stored.id);
    expect(booking.userId).toBe(user.id);
    expect(booking.tickets).toBe(3);
    expect(booking.totalPrice).toBe(3751.5);
    expect(typeof booking.totalPrice).toBe('number');
    expect(booking.status).toBe('CONFIRMED');

    // Asserted before the stamp is read: a booking that forgot to stamp it should fail on this line,
    // not on an invalid date a line later.
    expect(booking.bookedAt).not.toBeNull();

    const stampedAt = Date.parse(booking.bookedAt);

    expect(new Date(stampedAt).toISOString()).toBe(booking.bookedAt);
    expect(stampedAt).toBeGreaterThanOrEqual(before - STAMP_MARGIN_MS);
    expect(stampedAt).toBeLessThanOrEqual(after + STAMP_MARGIN_MS);

    expect(booking.event.id).toBe(event.id);
    expect(booking.event.eventCode).toBe(event.eventCode);
    expect(booking.event.name).toBe(event.name);
    expect(booking.event.venue).toBe(event.venue);
    expect(booking.event.category).toBe(event.category);
    expect(booking.event.startsAt).toBe(event.startsAt.toISOString());

    expect(stored.userId).toBe(user.id);
    expect(stored.eventId).toBe(event.id);
    expect(stored.tickets).toBe(3);
    expect(stored.totalPrice.toFixed(2)).toBe('3751.50');
    expect(stored.status).toBe('CONFIRMED');
    expect(stored.cancelledAt).toBeNull();
    expect(stored.bookedAt.toISOString()).toBe(booking.bookedAt);

    expect(afterBooking.totalSeats).toBe(40);
    expect(afterBooking.seatsAvailable).toBe(37);
  });

  it('answers with the contract fields and nothing else', async () => {
    const user = await createUser();
    const event = await createEvent();

    const response = await postBooking(event.id, tokenFor('USER', user.id));

    expect(response.status).toBe(201);

    const booking = bookingOf(response);

    expect(Object.keys(booking).sort()).toEqual(BOOKING_FIELDS);
    expect(Object.keys(booking.event).sort()).toEqual(BOOKING_EVENT_FIELDS);
  });

  it('computes the total price in decimal arithmetic', async () => {
    const user = await createUser();
    const event = await createEvent({ ticketPrice: '19.99', totalSeats: 5, seatsAvailable: 5 });

    const response = await postBooking(event.id, tokenFor('USER', user.id), { tickets: 3 });

    expect(response.status).toBe(201);

    const booking = bookingOf(response);
    const stored = await storedBooking(booking.id);

    // A float round trip would have made this 59.97000000000001, so the amount is decimal arithmetic
    // (`specs/01-data-model.md`) rather than a multiplication the binary representation decides.
    expect(booking.totalPrice).toBe(59.97);
    expect(stored.totalPrice.toFixed(2)).toBe('59.97');
  });

  it('sells the event out when the tickets take the last seats', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 4, seatsAvailable: 4 });

    const response = await postBooking(event.id, tokenFor('USER', user.id), { tickets: 4 });

    expect(response.status).toBe(201);

    const booking = bookingOf(response);
    const afterBooking = await storedEvent(event.id);

    expect(booking.tickets).toBe(4);
    expect(afterBooking.totalSeats).toBe(4);
    expect(afterBooking.seatsAvailable).toBe(0);
  });

  it('lets one user hold several bookings for the same event', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 10 });
    const token = tokenFor('USER', user.id);

    const first = await postBooking(event.id, token, { tickets: 1 });
    const second = await postBooking(event.id, token, { tickets: 2 });

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);

    const afterBooking = await storedEvent(event.id);

    // `specs/01-data-model.md` makes each booking its own record, so booking the same event twice is
    // two rows rather than one booking whose ticket count grew.
    expect(bookingOf(first).id).not.toBe(bookingOf(second).id);
    expect(await bookingCount()).toBe(2);
    expect(afterBooking.seatsAvailable).toBe(7);
  });

  it('lets an admin book as well', async () => {
    const admin = await createUser('admin@example.test', 'ADMIN');
    const event = await createEvent();

    const response = await postBooking(event.id, tokenFor('ADMIN', admin.id));

    expect(response.status).toBe(201);

    const booking = bookingOf(response);

    expect(booking.userId).toBe(admin.id);
    expect(booking.status).toBe('CONFIRMED');
  });

  it('refuses a request with no token and writes nothing', async () => {
    const event = await createEvent();

    const response = await postBooking(event.id, null);

    expect(response.status).toBe(401);
    expect(failureOf(response).error.code).toBe('UNAUTHENTICATED');
    expect(response.body).not.toHaveProperty('data');
    expect(await bookingCount()).toBe(0);
    await expectUntouched(event.id, event);
  });
});
