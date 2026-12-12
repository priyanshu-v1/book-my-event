import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { prisma } from '../../../src/database/prisma.js';
import type { Event } from '../../../src/generated/prisma/client.js';
import { app } from '../../helpers/app.js';
import { tokenFor } from '../../helpers/auth.js';
import { useTestDatabase } from '../../helpers/database.js';
import { eventOf } from '../../helpers/events.js';
import { createBooking, createEvent as seedEvent, createUser } from '../../helpers/factories.js';
import { failureOf } from '../../helpers/response.js';

useTestDatabase();

/**
 * `PUT /api/events/:id` (`specs/03-events.md`, Update).
 *
 * The endpoint replaces the editable half of an event — everything a published listing shows — and
 * deliberately leaves capacity alone, because seats change only through
 * `POST /api/events/:id/add-seats` (`specs/05-bookings.md`). The suite drives the real app over HTTP
 * and seeds through the factory rather than through `POST /api/events`, so a case about an update
 * never depends on creation working.
 *
 * Three subjects deliberately belong to other suites. The unique event code rule is owned by
 * `event-code.test.ts`, which states it once across create and update. The field rules themselves are
 * stated in full by `create.test.ts`: both endpoints read one schema, so the cases here are one per
 * rule family rather than a second copy of that matrix. Cancellation is the next task's suite.
 */

/** An update that is valid in every field; `specs/03` keeps `totalSeats` out of the body. */
const VALID_UPDATE = {
  eventCode: 'WINTER-JAZZ-2027',
  name: 'Winter Jazz',
  venue: 'Blue Note Hall',
  category: 'CONCERT',
  startsAt: '2027-06-20T19:00:00.000Z',
  ticketPrice: 900.5,
};

/** The fields `specs/03` says an event response carries, which an updated event must carry too. */
const EVENT_FIELDS = [
  'cancelledAt',
  'category',
  'createdAt',
  'eventCode',
  'id',
  'name',
  'seatsAvailable',
  'startsAt',
  'status',
  'ticketPrice',
  'totalSeats',
  'updatedAt',
  'venue',
];

/** The fields `specs/03` makes the body responsible for: the update replaces all of them. */
const EDITABLE_FIELDS = Object.keys(VALID_UPDATE);

/**
 * A well-formed identifier no event holds.
 *
 * The column is a UUID, so this is the "names no row" case; an id of the wrong shape never reaches
 * the database at all and is refused as bad input.
 */
const UNKNOWN_ID = '0195f7c2-1d3a-7a4b-8f2e-9c0d1e2f3a4b';

/**
 * Calls `PUT /api/events/:id` as an admin, unless a case hands over another token or none at all.
 */
function updateEvent(
  id: string,
  body: Record<string, unknown> = VALID_UPDATE,
  token: string | null = tokenFor('ADMIN'),
) {
  const call = request(app).put(`/api/events/${id}`).send(body);

  return token === null ? call : call.set('Authorization', `Bearer ${token}`);
}

/** The event as it was stored, so a case can assert what was written as well as what came back. */
function storedEvent(id: string) {
  return prisma.event.findUniqueOrThrow({ where: { id } });
}

/** The fields a validation failure names, which is how a client learns what to fix. */
function invalidFieldsOf(response: request.Response): readonly string[] {
  return (failureOf(response).error.details ?? []).map((entry) => entry.field);
}

/**
 * How many events exist, which is how a case proves an update replaced a row instead of adding one.
 */
function eventCount() {
  return prisma.event.count();
}

/**
 * Asserts the event a refused request named still holds every field the seed wrote.
 *
 * `updatedAt` is the witness that matters most: Prisma refreshes it on any write, so a value that
 * survived the request is proof nothing was written — the rule `specs/00` states as "a request that
 * violates a business rule changes no data".
 */
async function expectUntouched(id: string, before: Event): Promise<void> {
  const after = await storedEvent(id);

  expect(after.eventCode).toBe(before.eventCode);
  expect(after.name).toBe(before.name);
  expect(after.venue).toBe(before.venue);
  expect(after.category).toBe(before.category);
  expect(after.startsAt).toEqual(before.startsAt);
  expect(after.ticketPrice.toFixed(2)).toBe(before.ticketPrice.toFixed(2));
  expect(after.totalSeats).toBe(before.totalSeats);
  expect(after.seatsAvailable).toBe(before.seatsAvailable);
  expect(after.status).toBe(before.status);
  expect(after.cancelledAt).toEqual(before.cancelledAt);
  expect(after.updatedAt).toEqual(before.updatedAt);
}

describe('PUT /api/events/:id', () => {
  it('replaces every editable field and answers 200 with the event', async () => {
    const seeded = await seedEvent({ eventCode: 'SUMMER-BEATS-2027' });

    const response = await updateEvent(seeded.id);

    expect(response.status).toBe(200);

    const event = eventOf(response);
    const stored = await storedEvent(seeded.id);

    expect(event.id).toBe(seeded.id);
    expect(event.eventCode).toBe(VALID_UPDATE.eventCode);
    expect(event.name).toBe(VALID_UPDATE.name);
    expect(event.venue).toBe(VALID_UPDATE.venue);
    expect(event.category).toBe('CONCERT');
    expect(event.startsAt).toBe(VALID_UPDATE.startsAt);
    expect(event.ticketPrice).toBe(VALID_UPDATE.ticketPrice);
    expect(typeof event.ticketPrice).toBe('number');
    expect(event.status).toBe('ACTIVE');
    expect(event.cancelledAt).toBeNull();
    expect(event.createdAt).toBe(seeded.createdAt.toISOString());
    expect(event.updatedAt).toBe(stored.updatedAt.toISOString());

    expect(stored.eventCode).toBe(VALID_UPDATE.eventCode);
    expect(stored.name).toBe(VALID_UPDATE.name);
    expect(stored.venue).toBe(VALID_UPDATE.venue);
    expect(stored.category).toBe('CONCERT');
    expect(stored.startsAt.toISOString()).toBe(VALID_UPDATE.startsAt);
    expect(stored.ticketPrice.toFixed(2)).toBe('900.50');
    expect(stored.status).toBe('ACTIVE');
    expect(stored.cancelledAt).toBeNull();

    expect(await eventCount()).toBe(1);
    expect(await prisma.event.findUnique({ where: { eventCode: 'SUMMER-BEATS-2027' } })).toBeNull();
  });

  it('normalises the code and trims the text fields', async () => {
    const seeded = await seedEvent({ eventCode: 'SUMMER-BEATS-2027' });

    const response = await updateEvent(seeded.id, {
      ...VALID_UPDATE,
      eventCode: '  winter-jazz-2027  ',
      name: '  Winter Jazz  ',
      venue: '  Blue Note Hall  ',
    });

    expect(response.status).toBe(200);

    const event = eventOf(response);
    const stored = await storedEvent(seeded.id);

    expect(event.eventCode).toBe('WINTER-JAZZ-2027');
    expect(event.name).toBe('Winter Jazz');
    expect(event.venue).toBe('Blue Note Hall');
    expect(stored.eventCode).toBe('WINTER-JAZZ-2027');
    expect(stored.name).toBe('Winter Jazz');
    expect(stored.venue).toBe('Blue Note Hall');
  });

  it('answers with the contract fields and nothing else', async () => {
    const seeded = await seedEvent();

    const response = await updateEvent(seeded.id);

    expect(response.status).toBe(200);

    const event = eventOf(response);

    expect(Object.keys(event).sort()).toEqual(EVENT_FIELDS);
    expect(event.id).toBe(seeded.id);
    expect(event.createdAt).toBe(seeded.createdAt.toISOString());
  });

  it('leaves the capacity and the seats already sold alone', async () => {
    const seeded = await seedEvent({ totalSeats: 10, seatsAvailable: 4 });

    const response = await updateEvent(seeded.id);

    expect(response.status).toBe(200);

    const event = eventOf(response);
    const stored = await storedEvent(seeded.id);

    expect(event.totalSeats).toBe(10);
    expect(event.seatsAvailable).toBe(4);
    expect(stored.totalSeats).toBe(10);
    expect(stored.seatsAvailable).toBe(4);
  });

  it('refuses a body that carries totalSeats', async () => {
    const seeded = await seedEvent();

    const response = await updateEvent(seeded.id, { ...VALID_UPDATE, totalSeats: 20 });

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
    expect(invalidFieldsOf(response)).toContain('totalSeats');
    expect(response.body).not.toHaveProperty('data');
    await expectUntouched(seeded.id, seeded);
  });

  it('refuses the fields an update does not let a client set', async () => {
    const seeded = await seedEvent();

    const response = await updateEvent(seeded.id, {
      ...VALID_UPDATE,
      seatsAvailable: 0,
      status: 'CANCELLED',
      cancelledAt: '2027-01-01T00:00:00.000Z',
      id: UNKNOWN_ID,
      createdAt: '2027-01-01T00:00:00.000Z',
    });

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
    expect(invalidFieldsOf(response)).toEqual(
      expect.arrayContaining(['seatsAvailable', 'status', 'cancelledAt', 'id', 'createdAt']),
    );
    await expectUntouched(seeded.id, seeded);
  });

  it('refuses a body that omits a field it edits', async () => {
    const seeded = await seedEvent();

    for (const field of EDITABLE_FIELDS) {
      const body: Record<string, unknown> = { ...VALID_UPDATE };

      delete body[field];

      const response = await updateEvent(seeded.id, body);

      expect(response.status).toBe(400);
      expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
      expect(invalidFieldsOf(response)).toContain(field);
    }

    await expectUntouched(seeded.id, seeded);
  });

  it('rejects an invalid field value without changing the event', async () => {
    const seeded = await seedEvent();

    const spoiled: readonly Record<string, unknown>[] = [
      { ticketPrice: 0 },
      { ticketPrice: '900.50' },
      { ticketPrice: 900.555 },
      { ticketPrice: 100000000 },
      { startsAt: 'not-a-date' },
      { startsAt: '2027-06-20' },
      { category: 'WORKSHOP' },
      { name: '   ' },
      { venue: 'v'.repeat(161) },
      { eventCode: 'AB' },
      { eventCode: 'A'.repeat(31) },
    ];

    for (const fields of spoiled) {
      const response = await updateEvent(seeded.id, { ...VALID_UPDATE, ...fields });

      expect(response.status).toBe(400);
      expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
      expect(invalidFieldsOf(response)).toContain(Object.keys(fields)[0]);
    }

    await expectUntouched(seeded.id, seeded);
  });

  it('accepts a start date in the past', async () => {
    const startsAt = '2020-01-01T00:00:00.000Z';
    const seeded = await seedEvent();

    const response = await updateEvent(seeded.id, { ...VALID_UPDATE, startsAt });

    expect(response.status).toBe(200);

    const event = eventOf(response);

    expect(event.startsAt).toBe(startsAt);
    expect(event.status).toBe('ACTIVE');
    expect((await storedEvent(seeded.id)).startsAt.toISOString()).toBe(startsAt);
  });

  it('refuses to update a cancelled event', async () => {
    const seeded = await seedEvent({ eventCode: 'SUMMER-BEATS-2027', status: 'CANCELLED' });

    const response = await updateEvent(seeded.id);

    expect(response.status).toBe(409);
    expect(failureOf(response).error.code).toBe('EVENT_CANCELLED');
    expect(response.body).not.toHaveProperty('data');
    await expectUntouched(seeded.id, seeded);
  });

  it('refuses an id that is not an identifier', async () => {
    const seeded = await seedEvent();

    const response = await updateEvent('not-a-uuid');

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
    expect(invalidFieldsOf(response)).toContain('id');
    expect(response.body).not.toHaveProperty('data');
    await expectUntouched(seeded.id, seeded);
  });

  it('tells the event it knows apart from an id that names none', async () => {
    const seeded = await seedEvent();

    const updated = await updateEvent(seeded.id);

    expect(updated.status).toBe(200);
    expect(eventOf(updated).id).toBe(seeded.id);

    // The successful call belongs to this case: an unmounted route answers 404 on its own, so a
    // refusal alone would pass before the endpoint exists.
    const afterUpdate = await storedEvent(seeded.id);
    const unknown = await updateEvent(UNKNOWN_ID);

    expect(unknown.status).toBe(404);
    expect(failureOf(unknown).error.code).toBe('NOT_FOUND');
    expect(unknown.body).not.toHaveProperty('data');
    await expectUntouched(seeded.id, afterUpdate);
  });

  it('refuses a request with no token', async () => {
    const seeded = await seedEvent();

    const response = await updateEvent(seeded.id, VALID_UPDATE, null);

    expect(response.status).toBe(401);
    expect(failureOf(response).error.code).toBe('UNAUTHENTICATED');
    expect(response.body).not.toHaveProperty('data');
    await expectUntouched(seeded.id, seeded);
  });

  it('refuses a normal user with 403 and changes nothing', async () => {
    const seeded = await seedEvent();

    const response = await updateEvent(seeded.id, VALID_UPDATE, tokenFor('USER'));

    expect(response.status).toBe(403);
    expect(failureOf(response).error.code).toBe('FORBIDDEN');
    expect(response.body).not.toHaveProperty('data');
    await expectUntouched(seeded.id, seeded);
  });

  it('leaves the price a booking was sold at untouched', async () => {
    const user = await createUser();
    const seeded = await seedEvent({ ticketPrice: '1250.50' });
    const booking = await createBooking(user.id, seeded.id, 2);

    const response = await updateEvent(seeded.id, { ...VALID_UPDATE, ticketPrice: 999.99 });

    expect(response.status).toBe(200);
    expect(eventOf(response).ticketPrice).toBe(999.99);

    const sold = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });

    expect(sold.totalPrice.toFixed(2)).toBe('2501.00');
    expect(sold.tickets).toBe(2);
  });
});

