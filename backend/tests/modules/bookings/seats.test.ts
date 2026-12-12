import { describe, expect, it } from 'vitest';

import { tokenFor } from '../../helpers/auth.js';
import { bookingCount, postBooking } from '../../helpers/bookings.js';
import { useTestDatabase } from '../../helpers/database.js';
import { expectUntouched } from '../../helpers/events.js';
import { createEvent, createUser } from '../../helpers/factories.js';
import { failureOf } from '../../helpers/response.js';

useTestDatabase();

/**
 * The seat-availability rule of `POST /api/events/:id/book` (`specs/05-bookings.md`, Booking rule 3
 * and business rule 4).
 *
 * This suite owns the upper end of the ticket count: a request for more tickets than the event has
 * left, the sold-out event included. `specs/05` answers it with 409 `INSUFFICIENT_SEATS` rather
 * than a validation failure, because the count is well formed and the event simply cannot seat it.
 * Every case also states business rule 2 — no booking row is written and `seatsAvailable` is
 * exactly as it was — since a refusal that moved a seat would be worse than the refusal itself.
 *
 * Four subjects deliberately belong elsewhere. The shape of `tickets` — 0, a negative number, 1.5,
 * `"2"` or a missing count — and the 400 that answers it are `tickets.test.ts`'s. The booking that
 * succeeds, including the one that takes the last seats and leaves the event sold out, is
 * `book.test.ts`'s; this suite seeds the sold-out state rather than reaching it, so no case here
 * depends on booking working. The event the request names — an id that is not a UUID, one that
 * names no row, or an event that has started or been cancelled — is `event-state.test.ts`'s. Two
 * requests racing for the last seats are the other half of business rule 4 and belong to the
 * concurrency suite of a later Red task: what is stated here is one request at a time.
 */

describe('POST /api/events/:id/book — the seats available', () => {
  it('refuses more tickets than the event has left', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 3 });
    const token = tokenFor('USER', user.id);

    // The event is deliberately part-sold, so the two counts tell the two counters apart: 4 is
    // above the seats left and below capacity, which only a comparison with `seatsAvailable`
    // refuses, and 11 is above both, so the refusal is the seats left rather than a capacity limit.
    for (const tickets of [4, 11]) {
      const response = await postBooking(event.id, token, { tickets });

      expect(response.status).toBe(409);
      expect(failureOf(response).error.code).toBe('INSUFFICIENT_SEATS');
      expect(response.body).not.toHaveProperty('data');
    }

    // Every refusal above is one that must not have touched anything (`specs/05` business rule 2).
    expect(await bookingCount()).toBe(0);
    await expectUntouched(event.id, event);
  });

  it('refuses a booking on a sold-out event', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 4, seatsAvailable: 0 });

    // The smallest booking a caller can ask for, on an event with nothing left to give: sold out is
    // the seat question at its limit, not a different one.
    const response = await postBooking(event.id, tokenFor('USER', user.id), { tickets: 1 });

    expect(response.status).toBe(409);
    expect(failureOf(response).error.code).toBe('INSUFFICIENT_SEATS');
    expect(response.body).not.toHaveProperty('data');
    expect(await bookingCount()).toBe(0);
    await expectUntouched(event.id, event);
  });
});
