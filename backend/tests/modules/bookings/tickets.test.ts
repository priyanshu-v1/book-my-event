import { describe, expect, it } from 'vitest';

import { tokenFor } from '../../helpers/auth.js';
import { bookingCount, postBooking } from '../../helpers/bookings.js';
import { useTestDatabase } from '../../helpers/database.js';
import { expectUntouched } from '../../helpers/events.js';
import { createEvent, createUser } from '../../helpers/factories.js';
import { failureOf, invalidFieldsOf } from '../../helpers/response.js';

useTestDatabase();

/**
 * The `tickets` field of `POST /api/events/:id/book` (`specs/05-bookings.md`, Booking rule 3).
 *
 * This suite owns what a ticket count may be: a whole number of at least one, spelled as a JSON
 * number. Every case states input validation — the 400 `VALIDATION_ERROR` `specs/05` names for a
 * count that is 0, negative, fractional, a string or missing — together with the rule that a
 * refused request changes no data (`specs/05` business rule 2): no booking row is written, and
 * `seatsAvailable` is exactly as it was.
 *
 * Three subjects deliberately belong elsewhere. A count above `seatsAvailable` and a sold-out event
 * are 409 `INSUFFICIENT_SEATS` — a rule about the event rather than about the field's shape — and
 * are the next Red task's suites, as are the unknown, started and cancelled event refusals. The
 * booking that succeeds — `tickets` exactly equal to the seats available included — is
 * `book.test.ts`. The price snapshot is owned by `update.test.ts` and the guard's token handling
 * by `authorization.test.ts`.
 *
 * `specs/00` rule 1 also puts this validation ahead of the event lookup, so a count this suite
 * refuses is a 400 even when the id names no event at all. No case here pins that ordering: the
 * unknown-event refusal is stated by the suite the next Red task writes.
 */

describe('POST /api/events/:id/book — the tickets field', () => {
  it('refuses a ticket count that is not a whole number of at least one', async () => {
    const user = await createUser();
    const event = await createEvent();
    const token = tokenFor('USER', user.id);

    // `specs/05` names 0, a negative number, 1.5, a string and a missing count; `null` joins them
    // because a null is no more a whole number of at least one than the rest of the list.
    for (const tickets of [0, -1, 1.5, '2', null]) {
      const response = await postBooking(event.id, token, { tickets });

      expect(response.status).toBe(400);
      expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
      expect(invalidFieldsOf(response)).toContain('tickets');
    }

    // Every refusal above is one that must not have touched anything (`specs/05` business rule 2).
    expect(await bookingCount()).toBe(0);
    await expectUntouched(event.id, event);
  });

  it('refuses a request that leaves the ticket count out', async () => {
    const user = await createUser();
    const event = await createEvent();

    const response = await postBooking(event.id, tokenFor('USER', user.id), {});

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
    expect(invalidFieldsOf(response)).toEqual(['tickets']);
    expect(response.body).not.toHaveProperty('data');

    expect(await bookingCount()).toBe(0);
    await expectUntouched(event.id, event);
  });
});
