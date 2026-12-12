import { describe, expect, it } from 'vitest';

import { tokenFor } from '../../helpers/auth.js';
import { bookingCount, bookingOf, postBooking } from '../../helpers/bookings.js';
import { useTestDatabase } from '../../helpers/database.js';
import { storedEvent } from '../../helpers/events.js';
import { createEvent, createUser } from '../../helpers/factories.js';
import { failureOf } from '../../helpers/response.js';

useTestDatabase();

/**
 * Concurrent bookings on `POST /api/events/:id/book` (`specs/05-bookings.md`, business rule 4 and
 * the parallel-requests edge case).
 *
 * This suite owns the requests that arrive together: whatever order the database settles them in,
 * no more seats may be sold than the event has, and the request that loses the race is refused with
 * 409 `INSUFFICIENT_SEATS` — the same answer a request arriving on its own gets. The calls are
 * started together and awaited together, so they overlap at the API and then at the database, where
 * `insertBooking` takes the seats with a guarded statement; a guard that matched nothing is the
 * refusal.
 *
 * A case therefore pins the seats that were sold rather than only the absence of a negative
 * counter: the ticket counts and the seats left have to add up, and every refusal has to be the one
 * code the spec names — an oversell that slipped past the guard would arrive as a 500 from the
 * `seats_available` CHECK instead of a 409. `specs/05` business rule 2 is stated too, since a
 * request refused in the race must leave no booking behind.
 *
 * Three subjects deliberately belong elsewhere. One request at a time — more tickets than remain, a
 * sold-out event — is `seats.test.ts`'s, and the started and cancelled event refusals are
 * `event-state.test.ts`'s. The shape of `tickets` is `tickets.test.ts`'s, and the booking that
 * succeeds on its own — its contract, its price, its stamp — is `book.test.ts`'s.
 */

describe('POST /api/events/:id/book — concurrent requests', () => {
  it('books exactly one of two requests for the last seat', async () => {
    const first = await createUser('first@example.test');
    const second = await createUser('second@example.test');
    const event = await createEvent({ totalSeats: 1, seatsAvailable: 1 });

    const [firstResponse, secondResponse] = await Promise.all([
      postBooking(event.id, tokenFor('USER', first.id), { tickets: 1 }),
      postBooking(event.id, tokenFor('USER', second.id), { tickets: 1 }),
    ]);

    const responses = [firstResponse, secondResponse];
    const callers = [first, second];
    const booked = responses.filter((response) => response.status === 201);
    const refused = responses.filter((response) => response.status !== 201);

    expect(booked).toHaveLength(1);
    expect(refused).toHaveLength(1);
    expect(refused[0].status).toBe(409);
    expect(failureOf(refused[0]).error.code).toBe('INSUFFICIENT_SEATS');
    expect(refused[0].body).not.toHaveProperty('data');

    // `Promise.all` keeps the order the requests were sent in, so the winning answer belongs to the
    // caller that sent it and the seat is the one that caller's own request asked for.
    const winner = callers[responses.indexOf(booked[0])];
    const booking = bookingOf(booked[0]);
    const afterBooking = await storedEvent(event.id);

    expect(booking.userId).toBe(winner.id);
    expect(booking.tickets).toBe(1);
    expect(await bookingCount()).toBe(1);
    expect(afterBooking.totalSeats).toBe(1);
    expect(afterBooking.seatsAvailable).toBe(0);
  });

  it('never sells more than the seats when a burst of requests arrives together', async () => {
    // Six callers and three seats: a guard that only checked the seats before writing, rather than
    // while writing, would sell the three the event does not have.
    const bookers = await Promise.all(
      ['ana', 'bo', 'cy', 'dee', 'eli', 'fay'].map((name) => createUser(`${name}@example.test`)),
    );
    const event = await createEvent({ totalSeats: 3, seatsAvailable: 3 });

    const responses = await Promise.all(
      bookers.map((booker) => postBooking(event.id, tokenFor('USER', booker.id), { tickets: 1 })),
    );

    const booked = responses.filter((response) => response.status === 201);
    const refused = responses.filter((response) => response.status !== 201);

    expect(booked).toHaveLength(3);
    expect(refused).toHaveLength(3);

    for (const response of refused) {
      expect(response.status).toBe(409);
      expect(failureOf(response).error.code).toBe('INSUFFICIENT_SEATS');
      expect(response.body).not.toHaveProperty('data');
    }

    const sold = booked
      .map((response) => bookingOf(response).tickets)
      .reduce((total, tickets) => total + tickets, 0);
    const afterBooking = await storedEvent(event.id);

    expect(await bookingCount()).toBe(3);
    expect(afterBooking.totalSeats).toBe(3);
    expect(afterBooking.seatsAvailable).toBe(0);

    // The seats the event gave up are exactly the tickets its bookings were sold, so no request
    // took a seat without a booking to show for it and the accounting cannot have drifted.
    expect(sold).toBe(afterBooking.totalSeats - afterBooking.seatsAvailable);
  });

  it('refuses a request the seats left cannot cover', async () => {
    const first = await createUser('first@example.test');
    const second = await createUser('second@example.test');
    const event = await createEvent({ totalSeats: 5, seatsAvailable: 5 });

    const [firstResponse, secondResponse] = await Promise.all([
      postBooking(event.id, tokenFor('USER', first.id), { tickets: 4 }),
      postBooking(event.id, tokenFor('USER', second.id), { tickets: 4 }),
    ]);

    const responses = [firstResponse, secondResponse];
    const booked = responses.filter((response) => response.status === 201);
    const refused = responses.filter((response) => response.status !== 201);

    expect(booked).toHaveLength(1);
    expect(refused).toHaveLength(1);
    expect(refused[0].status).toBe(409);
    expect(failureOf(refused[0]).error.code).toBe('INSUFFICIENT_SEATS');
    expect(bookingOf(booked[0]).tickets).toBe(4);

    const afterBooking = await storedEvent(event.id);

    // Both requests asked for four of the five seats, so both passed the seat check the service
    // makes; the guard is what refuses the loser, and the event keeps the one seat its winner left
    // rather than the four the loser would have taken from it.
    expect(await bookingCount()).toBe(1);
    expect(afterBooking.seatsAvailable).toBe(1);
  });
});
