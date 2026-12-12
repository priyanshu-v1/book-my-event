import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { prisma } from '../../../src/database/prisma.js';
import { app } from '../../helpers/app.js';
import { tokenFor } from '../../helpers/auth.js';
import { useTestDatabase } from '../../helpers/database.js';
import { eventOf } from '../../helpers/events.js';
import { failureOf } from '../../helpers/response.js';

useTestDatabase();

/**
 * `POST /api/events` (`specs/03-events.md`).
 *
 * The suite drives the real app over HTTP, so what it proves is the contract: the event that ends up
 * in the database and the event object the client is handed back. A token is signed rather than
 * logged in for, because the guard reads the caller from the token alone — the same reason
 * `authorization.test.ts` needs no account.
 *
 * Two subjects deliberately belong to other suites: the unique event code (`specs/03` rule 1) and the
 * listing, update and cancellation endpoints.
 */

/** A creation that is valid in every field, before a case spoils one of them. */
const VALID = {
  eventCode: 'SUMMER-BEATS-2027',
  name: 'Summer Beats',
  venue: 'Sunshine Arena',
  category: 'CONCERT',
  startsAt: '2027-03-14T18:30:00.000Z',
  ticketPrice: 1250.75,
  totalSeats: 40,
};

/** `specs/01-data-model.md` makes the id a UUID, and Prisma generates the seventh version. */
const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Calls `POST /api/events` as an admin, unless a case hands over another token or none at all. */
function createEvent(
  body: Record<string, unknown> = VALID,
  token: string | null = tokenFor('ADMIN'),
) {
  const call = request(app).post('/api/events').send(body);

  return token === null ? call : call.set('Authorization', `Bearer ${token}`);
}

/** The event as it was stored, so a case can assert what was written as well as what came back. */
function storedEvent(eventCode = VALID.eventCode) {
  return prisma.event.findUniqueOrThrow({ where: { eventCode } });
}

/** The fields a validation failure names, which is how a client learns what to fix. */
function invalidFieldsOf(response: request.Response): readonly string[] {
  return (failureOf(response).error.details ?? []).map((entry) => entry.field);
}

/** How many events exist, which is how a case proves that a rejected request changed nothing. */
function eventCount() {
  return prisma.event.count();
}

describe('POST /api/events', () => {
  it('creates the event and answers 201 with it', async () => {
    const response = await createEvent();

    expect(response.status).toBe(201);

    const event = eventOf(response);
    const stored = await storedEvent();

    expect(event.id).toMatch(UUID_V7);
    expect(event.id).toBe(stored.id);
    expect(event.eventCode).toBe(VALID.eventCode);
    expect(event.name).toBe(VALID.name);
    expect(event.venue).toBe(VALID.venue);
    expect(event.category).toBe('CONCERT');
    expect(event.startsAt).toBe(VALID.startsAt);
    expect(event.ticketPrice).toBe(VALID.ticketPrice);
    expect(typeof event.ticketPrice).toBe('number');
    expect(event.totalSeats).toBe(VALID.totalSeats);
    expect(event.seatsAvailable).toBe(VALID.totalSeats);
    expect(event.status).toBe('ACTIVE');
    expect(event.cancelledAt).toBeNull();
    expect(event.createdAt).toBe(stored.createdAt.toISOString());
    expect(event.updatedAt).toBe(stored.updatedAt.toISOString());

    expect(stored.name).toBe(VALID.name);
    expect(stored.venue).toBe(VALID.venue);
    expect(stored.category).toBe('CONCERT');
    expect(stored.startsAt.toISOString()).toBe(VALID.startsAt);
    expect(stored.seatsAvailable).toBe(VALID.totalSeats);
    expect(stored.status).toBe('ACTIVE');
    expect(stored.cancelledAt).toBeNull();
  });

  it('answers with the contract fields and nothing else', async () => {
    const event = eventOf(await createEvent());

    expect(Object.keys(event).sort()).toEqual([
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
    ]);
  });

  it('normalises the event code and trims the text fields', async () => {
    const response = await createEvent({
      ...VALID,
      eventCode: '  summer-beats-2027  ',
      name: '  Summer Beats  ',
      venue: '  Sunshine Arena  ',
    });

    expect(response.status).toBe(201);

    const event = eventOf(response);
    const stored = await storedEvent('SUMMER-BEATS-2027');

    expect(event.eventCode).toBe('SUMMER-BEATS-2027');
    expect(event.name).toBe('Summer Beats');
    expect(event.venue).toBe('Sunshine Arena');
    expect(stored.name).toBe('Summer Beats');
    expect(stored.venue).toBe('Sunshine Arena');
  });

  it('accepts a start date in the past', async () => {
    const startsAt = '2020-01-01T00:00:00.000Z';

    const response = await createEvent({ ...VALID, startsAt });

    expect(response.status).toBe(201);
    expect(eventOf(response).startsAt).toBe(startsAt);
    expect(eventOf(response).status).toBe('ACTIVE');
    expect((await storedEvent()).startsAt.toISOString()).toBe(startsAt);
  });

  it('stores a date-time carrying an offset as the same UTC instant', async () => {
    const response = await createEvent({ ...VALID, startsAt: '2027-03-15T00:00:00.000+05:30' });

    expect(response.status).toBe(201);
    expect(eventOf(response).startsAt).toBe('2027-03-14T18:30:00.000Z');
  });

  it('refuses a request with no token', async () => {
    const response = await createEvent(VALID, null);

    expect(response.status).toBe(401);
    expect(failureOf(response).error.code).toBe('UNAUTHENTICATED');
    expect(response.body).not.toHaveProperty('data');
    expect(await eventCount()).toBe(0);
  });

  it('refuses a normal user with 403 and creates nothing', async () => {
    const response = await createEvent(VALID, tokenFor('USER'));

    expect(response.status).toBe(403);
    expect(failureOf(response).error.code).toBe('FORBIDDEN');
    expect(await eventCount()).toBe(0);
  });

  it('reports every field it cannot work without in one response', async () => {
    const response = await createEvent({});

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
    expect(invalidFieldsOf(response)).toEqual(
      expect.arrayContaining([
        'eventCode',
        'name',
        'venue',
        'category',
        'startsAt',
        'ticketPrice',
        'totalSeats',
      ]),
    );
    expect(await eventCount()).toBe(0);
  });

  it('rejects a field the endpoint does not accept', async () => {
    const response = await createEvent({ ...VALID, seatsAvailable: 40, status: 'CANCELLED' });

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
    expect(invalidFieldsOf(response)).toEqual(expect.arrayContaining(['seatsAvailable', 'status']));
    expect(await eventCount()).toBe(0);
  });

  it('rejects a price that is not a positive number of at most two decimals', async () => {
    for (const ticketPrice of [0, -5, '1250.75', null, 1250.755]) {
      const response = await createEvent({ ...VALID, ticketPrice });

      expect(response.status).toBe(400);
      expect(invalidFieldsOf(response)).toContain('ticketPrice');
    }

    expect(await eventCount()).toBe(0);
  });

  it('accepts a price just above zero and the largest the column can hold', async () => {
    const cheapest = await createEvent({ ...VALID, eventCode: 'CHEAPEST', ticketPrice: 0.01 });
    const dearest = await createEvent({ ...VALID, eventCode: 'DEAREST', ticketPrice: 99999999.99 });

    expect(cheapest.status).toBe(201);
    expect(eventOf(cheapest).ticketPrice).toBe(0.01);
    expect(dearest.status).toBe(201);
    expect(eventOf(dearest).ticketPrice).toBe(99999999.99);
  });

  it('rejects a price the column cannot store', async () => {
    const response = await createEvent({ ...VALID, ticketPrice: 100000000 });

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
    expect(invalidFieldsOf(response)).toContain('ticketPrice');
    expect(await eventCount()).toBe(0);
  });

  it('rejects a capacity that is not a whole number of at least one', async () => {
    for (const totalSeats of [0, -3, 1.5, '10']) {
      const response = await createEvent({ ...VALID, totalSeats });

      expect(response.status).toBe(400);
      expect(invalidFieldsOf(response)).toContain('totalSeats');
    }

    expect(await eventCount()).toBe(0);
  });

  it('accepts a capacity of one and the largest the column can hold', async () => {
    const single = await createEvent({ ...VALID, eventCode: 'ONE-SEAT', totalSeats: 1 });
    const fullHouse = await createEvent({
      ...VALID,
      eventCode: 'FULL-HOUSE',
      totalSeats: 2147483647,
    });

    expect(single.status).toBe(201);
    expect(eventOf(single).seatsAvailable).toBe(1);
    expect(fullHouse.status).toBe(201);
    expect(eventOf(fullHouse).totalSeats).toBe(2147483647);
  });

  it('rejects a capacity the column cannot store instead of failing', async () => {
    const response = await createEvent({ ...VALID, totalSeats: 2147483648 });

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
    expect(invalidFieldsOf(response)).toContain('totalSeats');
    expect(await eventCount()).toBe(0);
  });

  it('rejects a start date that is not an ISO-8601 instant', async () => {
    for (const startsAt of ['not-a-date', '2027-03-14', 1773000000000, null]) {
      const response = await createEvent({ ...VALID, startsAt });

      expect(response.status).toBe(400);
      expect(invalidFieldsOf(response)).toContain('startsAt');
    }

    expect(await eventCount()).toBe(0);
  });

  it('rejects a category outside the four the assessment defines', async () => {
    for (const category of ['WORKSHOP', 'concert']) {
      const response = await createEvent({ ...VALID, category });

      expect(response.status).toBe(400);
      expect(invalidFieldsOf(response)).toContain('category');
    }

    expect(await eventCount()).toBe(0);
  });

  it('accepts each of the four categories', async () => {
    for (const category of ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']) {
      const response = await createEvent({ ...VALID, eventCode: `${category}-NIGHT`, category });

      expect(response.status).toBe(201);
      expect(eventOf(response).category).toBe(category);
    }
  });

  it('rejects a blank or over-long name or venue', async () => {
    const blankName = await createEvent({ ...VALID, name: '   ' });
    const longName = await createEvent({ ...VALID, name: 'n'.repeat(121) });
    const blankVenue = await createEvent({ ...VALID, venue: '' });
    const longVenue = await createEvent({ ...VALID, venue: 'v'.repeat(161) });

    expect(blankName.status).toBe(400);
    expect(invalidFieldsOf(blankName)).toContain('name');
    expect(longName.status).toBe(400);
    expect(invalidFieldsOf(longName)).toContain('name');
    expect(blankVenue.status).toBe(400);
    expect(invalidFieldsOf(blankVenue)).toContain('venue');
    expect(longVenue.status).toBe(400);
    expect(invalidFieldsOf(longVenue)).toContain('venue');
    expect(await eventCount()).toBe(0);
  });

  it('rejects an event code outside three to thirty characters once normalised', async () => {
    const tooShort = await createEvent({ ...VALID, eventCode: 'AB' });
    const tooLong = await createEvent({ ...VALID, eventCode: 'A'.repeat(31) });
    const shortOnceTrimmed = await createEvent({ ...VALID, eventCode: '  ab  ' });

    expect(tooShort.status).toBe(400);
    expect(invalidFieldsOf(tooShort)).toContain('eventCode');
    expect(tooLong.status).toBe(400);
    expect(invalidFieldsOf(tooLong)).toContain('eventCode');
    expect(shortOnceTrimmed.status).toBe(400);
    expect(invalidFieldsOf(shortOnceTrimmed)).toContain('eventCode');
    expect(await eventCount()).toBe(0);
  });

  it('accepts a code of exactly three and of exactly thirty characters', async () => {
    const shortest = await createEvent({ ...VALID, eventCode: 'ABC' });
    const longest = await createEvent({ ...VALID, eventCode: 'A'.repeat(30) });

    expect(shortest.status).toBe(201);
    expect(longest.status).toBe(201);
  });

  it('writes nothing when the input is invalid', async () => {
    const response = await createEvent({
      eventCode: '',
      category: 'WORKSHOP',
      ticketPrice: -1,
      totalSeats: 0,
    });

    expect(response.status).toBe(400);
    expect(await eventCount()).toBe(0);
  });
});
