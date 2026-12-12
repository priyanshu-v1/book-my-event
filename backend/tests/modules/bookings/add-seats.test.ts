import { describe, expect, it } from 'vitest';

import { tokenFor } from '../../helpers/auth.js';
import { addSeats, bookingOf, postBooking } from '../../helpers/bookings.js';
import { useTestDatabase } from '../../helpers/database.js';
import {
  eventOf,
  EVENT_FIELDS,
  expectUntouched,
  storedEvent,
  UNKNOWN_ID,
} from '../../helpers/events.js';
import { createEvent, createUser } from '../../helpers/factories.js';
import { failureOf, invalidFieldsOf } from '../../helpers/response.js';

useTestDatabase();

/**
 * `POST /api/events/:id/add-seats` (`specs/05-bookings.md`, Adding seats).
 *
 * This suite owns the whole rule: an admin raises the capacity and the seats available by the same
 * amount, which is what reopens the seats a booking took; `seats` is a whole number of at least
 * one; the event must exist and must not have been cancelled; and a refused request changes nothing
 * (`specs/05`, business rule 2). The suite drives the real app over HTTP and seeds through the
 * factory, so the state a case is about never depends on another endpoint — with one deliberate
 * exception, the case that proves the reopened seats are genuinely bookable, which books them.
 *
 * Three subjects deliberately belong elsewhere. Cancelling a booking is `cancel.test.ts`'s and
 * booking tickets is `book.test.ts`'s; the guard's own behaviour with a malformed or expired token
 * is `authorization.test.ts`'s, while the request that carries no token and the normal user's 403
 * are pinned here, as they are for every write endpoint. `specs/05` gives this endpoint no
 * `EVENT_ALREADY_STARTED` refusal — only a cancelled event is refused — so a case states that a
 * started event which is still `ACTIVE` can be topped up.
 */

/**
 * The largest capacity the `int4` column holds (`specs/01-data-model.md`).
 *
 * A seat count the column cannot store is bad input rather than a server fault, which is what makes
 * this bound worth stating — both the count itself and the capacity it would produce.
 */
const MAX_CAPACITY = 2_147_483_647;

describe('POST /api/events/:id/add-seats', () => {
  it('raises the capacity and the seats available by the same amount', async () => {
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 3 });

    const response = await addSeats(event.id, tokenFor('ADMIN'), { seats: 5 });

    expect(response.status).toBe(200);

    const updated = eventOf(response);
    const stored = await storedEvent(event.id);

    expect(updated.id).toBe(event.id);
    expect(updated.totalSeats).toBe(15);
    expect(updated.seatsAvailable).toBe(8);
    expect(stored.totalSeats).toBe(15);
    expect(stored.seatsAvailable).toBe(8);
    expect(stored.status).toBe('ACTIVE');
  });

  it('answers with the event contract and nothing else', async () => {
    const event = await createEvent({ ticketPrice: '1250.50', totalSeats: 10, seatsAvailable: 3 });

    const response = await addSeats(event.id, tokenFor('ADMIN'), { seats: 5 });

    expect(response.status).toBe(200);

    const updated = eventOf(response);

    expect(Object.keys(updated).sort()).toEqual(EVENT_FIELDS);
    expect(updated.ticketPrice).toBe(1250.5);
    expect(typeof updated.ticketPrice).toBe('number');
    expect(updated.status).toBe('ACTIVE');
    expect(updated.cancelledAt).toBeNull();
  });

  it('reopens the seats it adds, so the event can be booked again', async () => {
    const user = await createUser();
    const event = await createEvent({ totalSeats: 4, seatsAvailable: 0 });

    const response = await addSeats(event.id, tokenFor('ADMIN'), { seats: 2 });

    expect(response.status).toBe(200);
    expect(eventOf(response).seatsAvailable).toBe(2);

    // The seats are genuinely reopened rather than only counted: a booking can take them.
    const booked = await postBooking(event.id, tokenFor('USER', user.id), { tickets: 2 });

    expect(booked.status).toBe(201);
    expect(bookingOf(booked).tickets).toBe(2);
    expect((await storedEvent(event.id)).seatsAvailable).toBe(0);
  });

  it('adds seats to an event that has already started', async () => {
    const event = await createEvent({
      startsAt: new Date('2020-01-01T00:00:00.000Z'),
      totalSeats: 10,
      seatsAvailable: 4,
    });

    // `specs/05` refuses a booking on an event that has started, and states no such refusal for a
    // top-up: capacity is the admin's to change until the event is cancelled.
    const response = await addSeats(event.id, tokenFor('ADMIN'), { seats: 3 });

    expect(response.status).toBe(200);
    expect(eventOf(response).totalSeats).toBe(13);
    expect(eventOf(response).seatsAvailable).toBe(7);
  });

  it('refuses a seat count that is not a whole number of at least one', async () => {
    const event = await createEvent();

    // The shapes `specs/05` names — 0, a negative number and a fraction — plus a string and a null,
    // which are no more whole numbers of at least one than the rest of the list.
    for (const seats of [0, -1, 1.5, '2', null]) {
      const response = await addSeats(event.id, tokenFor('ADMIN'), { seats });

      expect(response.status).toBe(400);
      expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
      expect(invalidFieldsOf(response)).toContain('seats');
      expect(response.body).not.toHaveProperty('data');
    }

    // Every refusal above is one that must not have touched anything (`specs/05`, business rule 2).
    await expectUntouched(event.id, event);
  });

  it('refuses a request that leaves the seat count out', async () => {
    const event = await createEvent();

    const response = await addSeats(event.id, tokenFor('ADMIN'), {});

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
    expect(invalidFieldsOf(response)).toEqual(['seats']);
    expect(response.body).not.toHaveProperty('data');
    await expectUntouched(event.id, event);
  });

  it('rejects a field the endpoint does not accept', async () => {
    const event = await createEvent();

    // Capacity is changed through this endpoint alone (`specs/03`, Update), so a body that tries to
    // set `totalSeats` outright is refused rather than partly obeyed (`specs/00` rule 6).
    const response = await addSeats(event.id, tokenFor('ADMIN'), { seats: 1, totalSeats: 20 });

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
    expect(invalidFieldsOf(response)).toEqual(['totalSeats']);
    expect(response.body).not.toHaveProperty('data');
    await expectUntouched(event.id, event);
  });

  it('accepts a top-up that fills the column exactly', async () => {
    const event = await createEvent({ totalSeats: MAX_CAPACITY - 1 });

    const response = await addSeats(event.id, tokenFor('ADMIN'), { seats: 1 });

    expect(response.status).toBe(200);
    expect(eventOf(response).totalSeats).toBe(MAX_CAPACITY);
    expect((await storedEvent(event.id)).seatsAvailable).toBe(MAX_CAPACITY);
  });

  it('refuses a seat count the column could not hold', async () => {
    const event = await createEvent();

    const response = await addSeats(event.id, tokenFor('ADMIN'), { seats: MAX_CAPACITY + 1 });

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
    expect(invalidFieldsOf(response)).toContain('seats');
    expect(response.body).not.toHaveProperty('data');
    await expectUntouched(event.id, event);
  });

  it('refuses a top-up that would push the capacity past what the column holds', async () => {
    const event = await createEvent({ totalSeats: MAX_CAPACITY });

    // The count is storable on its own; the capacity it would produce is not, and a value the
    // column rejects is bad input rather than the 500 it would otherwise become.
    const response = await addSeats(event.id, tokenFor('ADMIN'), { seats: 1 });

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
    expect(invalidFieldsOf(response)).toContain('seats');
    expect(response.body).not.toHaveProperty('data');
    await expectUntouched(event.id, event);
  });

  it('refuses an id that is not an identifier', async () => {
    const event = await createEvent();

    // Bad input rather than a missing resource: the id is refused before anything is looked up
    // (`specs/00` rule 1), so the event the caller meant is never reached.
    const response = await addSeats('not-a-uuid', tokenFor('ADMIN'), { seats: 5 });

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
    expect(invalidFieldsOf(response)).toContain('id');
    expect(response.body).not.toHaveProperty('data');
    await expectUntouched(event.id, event);
  });

  it('tells the event it knows apart from an id that names none', async () => {
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 3 });

    const toppedUp = await addSeats(event.id, tokenFor('ADMIN'), { seats: 5 });

    expect(toppedUp.status).toBe(200);
    expect(eventOf(toppedUp).totalSeats).toBe(15);

    // The successful call belongs to this case: an unmounted route answers 404 on its own, so a
    // refusal alone would pass before the endpoint exists. It also leaves the capacity the failed
    // request below must not touch.
    const afterTopUp = await storedEvent(event.id);
    const unknown = await addSeats(UNKNOWN_ID, tokenFor('ADMIN'), { seats: 5 });

    expect(unknown.status).toBe(404);
    expect(failureOf(unknown).error.code).toBe('NOT_FOUND');
    expect(unknown.body).not.toHaveProperty('data');
    await expectUntouched(event.id, afterTopUp);
  });

  it('refuses a cancelled event and changes nothing', async () => {
    const event = await createEvent({ status: 'CANCELLED' });

    const response = await addSeats(event.id, tokenFor('ADMIN'), { seats: 5 });

    expect(response.status).toBe(409);
    expect(failureOf(response).error.code).toBe('EVENT_CANCELLED');
    expect(response.body).not.toHaveProperty('data');
    await expectUntouched(event.id, event);
  });

  it('refuses a request with no token and changes nothing', async () => {
    const event = await createEvent();

    const response = await addSeats(event.id, null, { seats: 5 });

    expect(response.status).toBe(401);
    expect(failureOf(response).error.code).toBe('UNAUTHENTICATED');
    expect(response.body).not.toHaveProperty('data');
    await expectUntouched(event.id, event);
  });

  it('refuses a normal user with 403 and changes nothing', async () => {
    const event = await createEvent();

    const response = await addSeats(event.id, tokenFor('USER'), { seats: 5 });

    expect(response.status).toBe(403);
    expect(failureOf(response).error.code).toBe('FORBIDDEN');
    expect(response.body).not.toHaveProperty('data');
    await expectUntouched(event.id, event);
  });
});
