import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { tokenFor } from '../../helpers/auth.js';
import {
  BOOKING_EVENT_FIELDS,
  BOOKING_FIELDS,
  bookingsOf,
  getMyBookings,
} from '../../helpers/bookings.js';
import { useTestDatabase } from '../../helpers/database.js';
import { createBooking, createEvent, createUser } from '../../helpers/factories.js';
import { dataOf, failureOf } from '../../helpers/response.js';

useTestDatabase();

/**
 * `GET /api/bookings/me` (`specs/05-bookings.md`, My bookings).
 *
 * The endpoint is the caller's own history and nobody else's: the rows it lists are the ones
 * `bookings.user_id` points at, most recently booked first, and a cancelled booking stays in the
 * list with its status rather than disappearing. The suite drives the real app over HTTP and seeds
 * through the factory, so a case about the list never depends on `POST /api/events/:id/book`
 * working; the call it makes and the contract it answers with come from `helpers/bookings.ts`.
 *
 * Three subjects deliberately belong to other suites. The cascade that turns an event's confirmed
 * bookings cancelled is asserted where the event is cancelled (`specs/05`, Event cancellation
 * cascade), so the cancelled booking here is seeded with its status instead of being produced
 * through the API. Cancelling a booking, and the refusals it shares with that task, is the
 * cancellation suite's. The guard's own behaviour with a malformed or expired token is
 * `authorization.test.ts`'s, and the request that carries no token at all is pinned here, as it is in
 * `book.test.ts` for the booking endpoint.
 */

/** A start date comfortably in the past: the event is over, and the booking is still listed. */
const STARTED = new Date('2020-01-01T00:00:00.000Z');

/** The ids of the bookings a response lists, in the order it lists them. */
function idsOf(response: request.Response): readonly string[] {
  return bookingsOf(response).map((booking) => booking.id);
}

describe('GET /api/bookings/me', () => {
  it('lists only the bookings the caller made', async () => {
    const caller = await createUser('caller@example.test');
    const other = await createUser('other@example.test');
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 6 });

    const first = await createBooking(caller.id, event.id, 3);
    const second = await createBooking(caller.id, event.id, 1);

    await createBooking(other.id, event.id, 2);

    const response = await getMyBookings(tokenFor('USER', caller.id));

    expect(response.status).toBe(200);

    // Compared as a set: the order the list arrives in is the ordering case's subject.
    expect([...idsOf(response)].sort()).toEqual([first.id, second.id].sort());
    expect(bookingsOf(response).every((booking) => booking.userId === caller.id)).toBe(true);
  });

  it('orders the bookings most recently booked first', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 6 });

    const oldest = await createBooking(user.id, event.id, 3, {
      bookedAt: new Date('2027-01-05T09:00:00.000Z'),
    });
    const newest = await createBooking(user.id, event.id, 1, {
      bookedAt: new Date('2027-02-20T14:30:00.000Z'),
    });
    const middle = await createBooking(user.id, event.id, 2, {
      bookedAt: new Date('2027-01-31T18:00:00.000Z'),
    });

    const response = await getMyBookings(tokenFor('USER', user.id));

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([newest.id, middle.id, oldest.id]);
    expect(bookingsOf(response).map((booking) => booking.bookedAt)).toEqual([
      '2027-02-20T14:30:00.000Z',
      '2027-01-31T18:00:00.000Z',
      '2027-01-05T09:00:00.000Z',
    ]);
  });

  it('keeps a cancelled booking in the list', async () => {
    const user = await createUser();
    const event = await createEvent();

    const confirmed = await createBooking(user.id, event.id, 2, {
      bookedAt: new Date('2027-01-10T10:00:00.000Z'),
    });
    const cancelled = await createBooking(user.id, event.id, 1, {
      status: 'CANCELLED',
      bookedAt: new Date('2027-02-11T11:00:00.000Z'),
    });

    const response = await getMyBookings(tokenFor('USER', user.id));

    expect(response.status).toBe(200);

    const listed = bookingsOf(response);

    expect(listed).toHaveLength(2);
    expect(listed.map((booking) => booking.id)).toEqual([cancelled.id, confirmed.id]);
    expect(listed.map((booking) => booking.status)).toEqual(['CANCELLED', 'CONFIRMED']);
  });

  it('answers an empty list when the caller has booked nothing', async () => {
    const caller = await createUser('caller@example.test');
    const other = await createUser('other@example.test');
    const event = await createEvent();

    await createBooking(other.id, event.id);

    const response = await getMyBookings(tokenFor('USER', caller.id));

    expect(response.status).toBe(200);
    expect(dataOf<{ bookings: readonly unknown[] }>(response)).toEqual({ bookings: [] });
  });

  it('answers each booking in the contract the booking endpoint uses', async () => {
    const user = await createUser();
    const event = await createEvent({
      eventCode: 'WINTER-JAZZ-2027',
      name: 'Winter Jazz',
      venue: 'Blue Note Hall',
      category: 'CONCERT',
      ticketPrice: '1250.50',
      totalSeats: 8,
      seatsAvailable: 3,
    });
    const stored = await createBooking(user.id, event.id, 2, { totalPrice: '2501.00' });

    const response = await getMyBookings(tokenFor('USER', user.id));

    expect(response.status).toBe(200);

    const [listed] = bookingsOf(response);

    expect(Object.keys(listed).sort()).toEqual(BOOKING_FIELDS);
    expect(Object.keys(listed.event).sort()).toEqual(BOOKING_EVENT_FIELDS);
    expect(listed.id).toBe(stored.id);
    expect(listed.tickets).toBe(2);
    expect(listed.totalPrice).toBe(2501);
    expect(typeof listed.totalPrice).toBe('number');
    expect(listed.status).toBe('CONFIRMED');
    expect(listed.userId).toBe(user.id);
    expect(listed.bookedAt).toBe(stored.bookedAt.toISOString());
    expect(listed.event.id).toBe(event.id);
    expect(listed.event.eventCode).toBe(event.eventCode);
    expect(listed.event.name).toBe(event.name);
    expect(listed.event.venue).toBe(event.venue);
    expect(listed.event.category).toBe(event.category);
    expect(listed.event.startsAt).toBe(event.startsAt.toISOString());
  });

  it('still lists a booking whose event has already started', async () => {
    const user = await createUser();
    const started = await createEvent({ eventCode: 'STARTED', startsAt: STARTED });
    const booking = await createBooking(user.id, started.id, 2);

    const response = await getMyBookings(tokenFor('USER', user.id));

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([booking.id]);
  });

  it('refuses a request with no token', async () => {
    const user = await createUser();
    const event = await createEvent();

    await createBooking(user.id, event.id);

    const response = await getMyBookings(null);

    expect(response.status).toBe(401);
    expect(failureOf(response).error.code).toBe('UNAUTHENTICATED');
    expect(response.body).not.toHaveProperty('data');
  });

  it('answers a normal user and an admin alike, each with their own bookings', async () => {
    const user = await createUser('user@example.test');
    const admin = await createUser('admin@example.test', 'ADMIN');
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 6 });

    const userBooking = await createBooking(user.id, event.id, 3);
    const adminBooking = await createBooking(admin.id, event.id, 1);

    const asUser = await getMyBookings(tokenFor('USER', user.id));
    const asAdmin = await getMyBookings(tokenFor('ADMIN', admin.id));

    expect(asUser.status).toBe(200);
    expect(asAdmin.status).toBe(200);
    expect(idsOf(asUser)).toEqual([userBooking.id]);
    expect(idsOf(asAdmin)).toEqual([adminBooking.id]);
  });
});
