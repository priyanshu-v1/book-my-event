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
 * `DELETE /api/events/:id` (`specs/03-events.md`, Cancel — logical delete).
 *
 * Cancelling an event is a status change, not a deletion: the row stays, the event's code stays
 * reserved, and the instant is stamped in `cancelledAt`, so the history of what was on sale survives.
 * The suite drives the real app over HTTP and seeds through the factory rather than through
 * `POST /api/events`, so a case about cancellation never depends on creation working.
 *
 * Three subjects deliberately belong to other suites. The unique event code rule is owned by
 * `event-code.test.ts`, which already states that a cancelled event keeps its code. The field rules
 * belong to `create.test.ts` and `update.test.ts`, which own the two schemas this endpoint does not
 * share. The cascade over confirmed bookings is owned by `specs/05-bookings.md` and tested in the
 * booking suites: this endpoint sets the event's own status, and nothing here asserts a booking's.
 */

/** The fields `specs/03` says an event response carries, which a cancelled event must carry too. */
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

/**
 * A well-formed identifier no event holds.
 *
 * The column is a UUID, so this is the "names no row" case; an id of the wrong shape never reaches
 * the database at all and is refused as bad input.
 */
const UNKNOWN_ID = '0195f7c2-1d3a-7a4b-8f2e-9c0d1e2f3a4b';

/**
 * How much slack the cancellation stamp is allowed either side of the request.
 *
 * The window is read by this process while the stamp is written by PostgreSQL, so a few seconds
 * absorb any clock difference between the two instead of making the case flaky. What the case still
 * proves is that the instant is the moment of cancellation: not `createdAt`, and not whatever a
 * previous request wrote.
 */
const STAMP_MARGIN_MS = 5_000;

/**
 * Calls `DELETE /api/events/:id` as an admin, unless a case hands over another token or none at all.
 */
function cancelEvent(id: string, token: string | null = tokenFor('ADMIN')) {
  const call = request(app).delete(`/api/events/${id}`);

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
 * How many events exist, which is how a case proves a cancellation kept its row instead of removing
 * it — and, for one code, that the code is still reserved.
 */
function eventCount(eventCode?: string) {
  return eventCode === undefined
    ? prisma.event.count()
    : prisma.event.count({ where: { eventCode } });
}

/**
 * Asserts the event a refused request named still holds every field the last write left behind.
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

describe('DELETE /api/events/:id', () => {
  it('cancels the event and answers 200 with it', async () => {
    const seeded = await seedEvent({
      eventCode: 'SUMMER-BEATS-2027',
      ticketPrice: '1250.50',
      totalSeats: 40,
      seatsAvailable: 12,
    });

    const before = Date.now();
    const response = await cancelEvent(seeded.id);
    const after = Date.now();

    expect(response.status).toBe(200);

    const event = eventOf(response);
    const stored = await storedEvent(seeded.id);

    // Asserted before the stamp is read: a cancellation that forgot to stamp it should fail on this
    // line, not on an invalid date a line later.
    expect(event.cancelledAt).not.toBeNull();

    const stampedAt = Date.parse(event.cancelledAt ?? '');

    expect(event.id).toBe(seeded.id);
    expect(event.eventCode).toBe(seeded.eventCode);
    expect(event.name).toBe(seeded.name);
    expect(event.venue).toBe(seeded.venue);
    expect(event.category).toBe(seeded.category);
    expect(event.startsAt).toBe(seeded.startsAt.toISOString());
    expect(event.ticketPrice).toBe(1250.5);
    expect(event.totalSeats).toBe(40);
    expect(event.seatsAvailable).toBe(12);
    expect(event.status).toBe('CANCELLED');

    expect(new Date(stampedAt).toISOString()).toBe(event.cancelledAt);
    expect(stored.cancelledAt?.toISOString()).toBe(event.cancelledAt);
    expect(stampedAt).toBeGreaterThan(seeded.createdAt.getTime());
    expect(stampedAt).toBeGreaterThanOrEqual(before - STAMP_MARGIN_MS);
    expect(stampedAt).toBeLessThanOrEqual(after + STAMP_MARGIN_MS);

    expect(event.createdAt).toBe(seeded.createdAt.toISOString());
    expect(Date.parse(event.updatedAt)).toBeGreaterThanOrEqual(seeded.updatedAt.getTime());

    expect(stored.status).toBe('CANCELLED');
    expect(stored.cancelledAt).not.toBeNull();
    expect(stored.name).toBe(seeded.name);
    expect(stored.startsAt).toEqual(seeded.startsAt);
  });

  it('answers with the contract fields and nothing else', async () => {
    const seeded = await seedEvent();

    const response = await cancelEvent(seeded.id);

    expect(response.status).toBe(200);

    const event = eventOf(response);

    expect(Object.keys(event).sort()).toEqual(EVENT_FIELDS);
    expect(event.id).toBe(seeded.id);
    expect(event.status).toBe('CANCELLED');
    expect(event.cancelledAt).not.toBeNull();
    expect(event.createdAt).toBe(seeded.createdAt.toISOString());
  });
  it('keeps the row and the event code instead of removing them', async () => {
    const seeded = await seedEvent({
      eventCode: 'SUMMER-BEATS-2027',
      totalSeats: 10,
      seatsAvailable: 4,
    });

    const response = await cancelEvent(seeded.id);

    expect(response.status).toBe(200);

    const stored = await storedEvent(seeded.id);

    expect(await eventCount()).toBe(1);
    expect(stored.id).toBe(seeded.id);
    expect(stored.eventCode).toBe(seeded.eventCode);
    expect(stored.name).toBe(seeded.name);
    expect(stored.venue).toBe(seeded.venue);
    expect(stored.category).toBe(seeded.category);
    expect(stored.startsAt).toEqual(seeded.startsAt);
    expect(stored.ticketPrice.toFixed(2)).toBe(seeded.ticketPrice.toFixed(2));
    expect(stored.totalSeats).toBe(seeded.totalSeats);
    expect(stored.seatsAvailable).toBe(seeded.seatsAvailable);
    expect(stored.createdAt).toEqual(seeded.createdAt);
    expect(stored.status).toBe('CANCELLED');
    expect(stored.cancelledAt).not.toBeNull();

    // The code is still taken, so nothing may reuse it.
    expect(await eventCount(seeded.eventCode)).toBe(1);
  });

  it('cancels an event that has already started', async () => {
    // `specs/03` asks only that the event still be ACTIVE: unlike cancelling a booking, cancelling an
    // event has no `EVENT_ALREADY_STARTED` failure, because withdrawing what was on sale stays possible.
    const seeded = await seedEvent({
      eventCode: 'SUMMER-BEATS-2026',
      startsAt: new Date('2020-01-01T00:00:00.000Z'),
    });

    const response = await cancelEvent(seeded.id);

    expect(response.status).toBe(200);
    expect(eventOf(response).status).toBe('CANCELLED');
    expect(eventOf(response).cancelledAt).not.toBeNull();
    expect((await storedEvent(seeded.id)).status).toBe('CANCELLED');
  });

  it('leaves the seats alone, returning none for the tickets already sold', async () => {
    const user = await createUser();
    const seeded = await seedEvent({ totalSeats: 10, seatsAvailable: 4 });

    await createBooking(user.id, seeded.id, 6);

    const response = await cancelEvent(seeded.id);

    expect(response.status).toBe(200);

    const event = eventOf(response);
    const stored = await storedEvent(seeded.id);

    expect(event.totalSeats).toBe(10);
    expect(event.seatsAvailable).toBe(4);
    expect(stored.totalSeats).toBe(10);
    expect(stored.seatsAvailable).toBe(4);
  });

  it('refuses a second cancellation and changes nothing', async () => {
    const seeded = await seedEvent({ eventCode: 'SUMMER-BEATS-2027' });

    const first = await cancelEvent(seeded.id);

    expect(first.status).toBe(200);
    expect(eventOf(first).status).toBe('CANCELLED');

    // Cancellation is terminal (`specs/03` rule 5), so the state the first call left is what the
    // second must leave exactly as it found it.
    const cancelled = await storedEvent(seeded.id);
    const second = await cancelEvent(seeded.id);

    expect(second.status).toBe(409);
    expect(failureOf(second).error.code).toBe('EVENT_CANCELLED');
    expect(second.body).not.toHaveProperty('data');
    await expectUntouched(seeded.id, cancelled);
  });

  it('refuses an id that is not an identifier', async () => {
    const seeded = await seedEvent();

    const response = await cancelEvent('not-a-uuid');

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
    expect(invalidFieldsOf(response)).toContain('id');
    expect(response.body).not.toHaveProperty('data');
    await expectUntouched(seeded.id, seeded);
  });

  it('tells the event it knows apart from an id that names none', async () => {
    const seeded = await seedEvent();

    const cancelled = await cancelEvent(seeded.id);

    expect(cancelled.status).toBe(200);
    expect(eventOf(cancelled).status).toBe('CANCELLED');

    // The successful call belongs to this case: an unmounted route answers 404 on its own, so a
    // refusal alone would pass before the endpoint exists.
    const afterCancel = await storedEvent(seeded.id);
    const unknown = await cancelEvent(UNKNOWN_ID);

    expect(unknown.status).toBe(404);
    expect(failureOf(unknown).error.code).toBe('NOT_FOUND');
    expect(unknown.body).not.toHaveProperty('data');
    await expectUntouched(seeded.id, afterCancel);
  });

  it('refuses a request with no token', async () => {
    const seeded = await seedEvent();

    const response = await cancelEvent(seeded.id, null);

    expect(response.status).toBe(401);
    expect(failureOf(response).error.code).toBe('UNAUTHENTICATED');
    expect(response.body).not.toHaveProperty('data');
    await expectUntouched(seeded.id, seeded);
  });

  it('refuses a normal user with 403 and changes nothing', async () => {
    const seeded = await seedEvent();

    const response = await cancelEvent(seeded.id, tokenFor('USER'));

    expect(response.status).toBe(403);
    expect(failureOf(response).error.code).toBe('FORBIDDEN');
    expect(response.body).not.toHaveProperty('data');
    await expectUntouched(seeded.id, seeded);
  });
});
