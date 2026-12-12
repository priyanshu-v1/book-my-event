import { describe, expect, it } from 'vitest';

import { tokenFor } from '../../helpers/auth.js';
import { bookingCount, bookingOf, postBooking } from '../../helpers/bookings.js';
import { useTestDatabase } from '../../helpers/database.js';
import { expectUntouched, storedEvent, UNKNOWN_ID } from '../../helpers/events.js';
import { createEvent, createUser } from '../../helpers/factories.js';
import { failureOf, invalidFieldsOf } from '../../helpers/response.js';

useTestDatabase();

/**
 * The event `POST /api/events/:id/book` names (`specs/05-bookings.md`, Booking rule 2, business
 * rule 5 and the id edge case).
 *
 * This suite owns whether the event may be booked at all: it must exist, still be `ACTIVE`, and
 * start in the future. Each refusal is stated on its own — an id naming no row is a 404
 * `NOT_FOUND`, a cancelled event is a 409 `EVENT_CANCELLED`, and an event that has started is a
 * 409 `EVENT_ALREADY_STARTED` — and an id that is not a UUID never reaches the database, because
 * `specs/00` rule 1 validates a path parameter like any other input and answers 400. Every refusal
 * also states `specs/05` business rule 2: no booking row is written and the event is exactly as it
 * was. The states are seeded through the factory rather than reached through the API, so no case
 * here depends on booking or cancellation working.
 *
 * Four subjects deliberately belong elsewhere. The shape of `tickets` is `tickets.test.ts`'s, and
 * the seat question — more tickets than remain, a sold-out event — is `seats.test.ts`'s, as is the
 * booking that succeeds. The guard's own behaviour with a missing, malformed or expired token is
 * `authorization.test.ts`'s, and the request that carries no token at all is already
 * `book.test.ts`'s. An event that is both past and cancelled pins no case, because `specs/05` fixes
 * no precedence between the two refusals and inventing one here would decide a rule the spec leaves
 * open.
 */

/** A start date comfortably in the past: the event started long ago, so it cannot be booked. */
const STARTED = new Date('2020-01-01T00:00:00.000Z');

/**
 * How far before "now" the near-boundary event started.
 *
 * An event starting exactly now cannot be pinned from outside the request — the server reads its
 * own clock while answering — so the boundary is approached from a few seconds away instead.
 * Seeding and one request take milliseconds, so no slow test is anywhere near crossing that
 * margin, and a rule that refused anything older than, say, a minute would still be caught here.
 */
const BOUNDARY_MARGIN_MS = 5_000;

describe('POST /api/events/:id/book — the event being booked', () => {
  it('refuses an event that has already started', async () => {
    const user = await createUser();
    const event = await createEvent({ startsAt: STARTED });

    const response = await postBooking(event.id, tokenFor('USER', user.id), { tickets: 1 });

    expect(response.status).toBe(409);
    expect(failureOf(response).error.code).toBe('EVENT_ALREADY_STARTED');
    expect(response.body).not.toHaveProperty('data');
    expect(await bookingCount()).toBe(0);
    await expectUntouched(event.id, event);
  });

  it('refuses an event that started moments ago', async () => {
    const user = await createUser();
    const event = await createEvent({ startsAt: new Date(Date.now() - BOUNDARY_MARGIN_MS) });

    const response = await postBooking(event.id, tokenFor('USER', user.id), { tickets: 1 });

    expect(response.status).toBe(409);
    expect(failureOf(response).error.code).toBe('EVENT_ALREADY_STARTED');
    expect(response.body).not.toHaveProperty('data');
    expect(await bookingCount()).toBe(0);
    await expectUntouched(event.id, event);
  });

  it('refuses a cancelled event', async () => {
    const user = await createUser();
    const event = await createEvent({ status: 'CANCELLED' });

    const response = await postBooking(event.id, tokenFor('USER', user.id), { tickets: 1 });

    expect(response.status).toBe(409);
    expect(failureOf(response).error.code).toBe('EVENT_CANCELLED');
    expect(response.body).not.toHaveProperty('data');
    expect(await bookingCount()).toBe(0);
    await expectUntouched(event.id, event);
  });

  it('refuses an id that is not an identifier', async () => {
    const user = await createUser();
    const event = await createEvent();

    // Bad input rather than a missing resource: the id is refused before anything is looked up
    // (`specs/00` rule 1), so the event the caller meant is never reached.
    const response = await postBooking('not-a-uuid', tokenFor('USER', user.id), { tickets: 1 });

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
    expect(invalidFieldsOf(response)).toContain('id');
    expect(response.body).not.toHaveProperty('data');
    expect(await bookingCount()).toBe(0);
    await expectUntouched(event.id, event);
  });

  it('tells the event it knows apart from an id that names none', async () => {
    const user = await createUser();
    const event = await createEvent();
    const token = tokenFor('USER', user.id);

    const booked = await postBooking(event.id, token, { tickets: 1 });

    expect(booked.status).toBe(201);
    expect(bookingOf(booked).status).toBe('CONFIRMED');

    // The successful call belongs to this case: an unmounted route answers 404 on its own, so a
    // refusal alone would pass before the endpoint exists. It also leaves the booking and the seats
    // the failed request below must not touch.
    const afterBooking = await storedEvent(event.id);
    const unknown = await postBooking(UNKNOWN_ID, token, { tickets: 1 });

    expect(unknown.status).toBe(404);
    expect(failureOf(unknown).error.code).toBe('NOT_FOUND');
    expect(unknown.body).not.toHaveProperty('data');
    expect(await bookingCount()).toBe(1);
    await expectUntouched(event.id, afterBooking);
  });
});
