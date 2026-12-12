import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { tokenFor } from '../../helpers/auth.js';
import { useTestDatabase } from '../../helpers/database.js';
import { EVENT_FIELDS, eventsOf, searchEvents } from '../../helpers/events.js';
import { createEvent } from '../../helpers/factories.js';
import { dataOf, failureOf, invalidFieldsOf } from '../../helpers/response.js';

useTestDatabase();

/**
 * `GET /api/events/search` (`specs/04-event-search.md`).
 *
 * The suite drives the real app over HTTP and seeds through the factory, so a case about a filter
 * never depends on event creation working, and it reads every answer through `helpers/events.ts`.
 * Each case states one filter, or one combination of them, in the terms `specs/04` states it.
 *
 * Three subjects belong to other suites: the unfiltered list and its order (`list.test.ts`), what
 * the guard does with a malformed or expired token (`authorization.test.ts`), and the contract
 * itself — asserted here once, only to prove search answers the same event object.
 */

/** A start date comfortably in the future: the factory's default, and the first of an ordered set. */
const UPCOMING = new Date('2027-03-14T18:30:00.000Z');

/** A start date comfortably in the past: the event has started, so an implicit bound must skip it. */
const STARTED = new Date('2020-01-01T00:00:00.000Z');

/**
 * A start date `minutes` after `UPCOMING`.
 *
 * Two events seeded into one case never share an instant, so the order a case asserts is decided by
 * `startsAt` alone rather than by whichever row the database happens to return first.
 */
function startAfter(minutes: number): Date {
  return new Date(UPCOMING.getTime() + minutes * 60_000);
}

/** The ids of the events a response lists, in the order it lists them. */
function idsOf(response: request.Response): readonly string[] {
  return eventsOf(response).map((event) => event.id);
}

/**
 * The fields a rejected query names, after proving the refusal itself is the expected one.
 *
 * A case that reads `details` must first be sure it is reading the refusal it asked for — at Red
 * the route answers 404 — so the three assertions every refusal shares live here, in order.
 */
async function fieldsRefused(query: Record<string, string> | string): Promise<readonly string[]> {
  const response = await searchEvents(query);

  expect(response.status).toBe(400);
  expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
  expect(response.body).not.toHaveProperty('data');

  return invalidFieldsOf(response);
}

describe('GET /api/events/search', () => {
  it('answers the upcoming active list when no parameter is sent', async () => {
    await createEvent({ eventCode: 'STARTED', startsAt: STARTED });
    const upcoming = await createEvent({ eventCode: 'UPCOMING', startsAt: UPCOMING });

    const response = await searchEvents();

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([upcoming.id]);
  });

  it('matches the name partially, wherever the fragment sits in it', async () => {
    const rock = await createEvent({
      eventCode: 'ROCK-NIGHT',
      name: 'Rock Night Live',
      startsAt: UPCOMING,
    });
    await createEvent({ eventCode: 'WINTER-JAZZ', name: 'Winter Jazz', startsAt: startAfter(1) });

    const prefix = await searchEvents({ name: 'rock' });
    const middle = await searchEvents({ name: 'NIGHT LIV' });

    expect(prefix.status).toBe(200);
    expect(idsOf(prefix)).toEqual([rock.id]);
    expect(middle.status).toBe(200);
    expect(idsOf(middle)).toEqual([rock.id]);
  });

  it('trims the name fragment and ignores its casing', async () => {
    const rock = await createEvent({
      eventCode: 'ROCK-NIGHT',
      name: 'Rock Night Live',
      startsAt: UPCOMING,
    });

    const response = await searchEvents({ name: '  ROCK NIGHT  ' });

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([rock.id]);
  });

  it('matches the venue partially and case-insensitively', async () => {
    await createEvent({ eventCode: 'ROCK-NIGHT', venue: 'Sunshine Arena', startsAt: UPCOMING });
    const jazz = await createEvent({
      eventCode: 'WINTER-JAZZ',
      venue: 'Blue Note Hall',
      startsAt: startAfter(1),
    });

    const response = await searchEvents({ venue: 'blue note' });

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([jazz.id]);
  });

  it('matches only the category named', async () => {
    await createEvent({ eventCode: 'ROCK-NIGHT', category: 'CONCERT', startsAt: UPCOMING });
    const derby = await createEvent({
      eventCode: 'CITY-DERBY',
      category: 'SPORTS',
      startsAt: startAfter(1),
    });

    const response = await searchEvents({ category: 'SPORTS' });

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([derby.id]);
  });

  it('includes an event starting exactly on either date bound', async () => {
    const dateFrom = '2027-05-01T10:00:00.000Z';
    const dateTo = '2027-07-01T10:00:00.000Z';

    const onLowerBound = await createEvent({
      eventCode: 'ON-LOWER',
      startsAt: new Date(dateFrom),
    });
    const inside = await createEvent({
      eventCode: 'INSIDE',
      startsAt: new Date('2027-06-01T10:00:00.000Z'),
    });
    const onUpperBound = await createEvent({ eventCode: 'ON-UPPER', startsAt: new Date(dateTo) });

    const response = await searchEvents({ dateFrom, dateTo });

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([onLowerBound.id, inside.id, onUpperBound.id]);
  });

  it('leaves out an event outside the date bounds', async () => {
    await createEvent({ eventCode: 'BEFORE', startsAt: new Date('2027-04-30T10:00:00.000Z') });
    const inside = await createEvent({
      eventCode: 'INSIDE',
      startsAt: new Date('2027-06-01T10:00:00.000Z'),
    });
    await createEvent({ eventCode: 'AFTER', startsAt: new Date('2027-07-01T10:00:00.001Z') });

    const response = await searchEvents({
      dateFrom: '2027-05-01T10:00:00.000Z',
      dateTo: '2027-07-01T10:00:00.000Z',
    });

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([inside.id]);
  });

  it('includes an event priced exactly at either price bound', async () => {
    const cheap = await createEvent({
      eventCode: 'CHEAP',
      ticketPrice: '900.50',
      startsAt: UPCOMING,
    });
    const rich = await createEvent({
      eventCode: 'RICH',
      ticketPrice: '1250.50',
      startsAt: startAfter(1),
    });
    await createEvent({ eventCode: 'PREMIUM', ticketPrice: '2000.00', startsAt: startAfter(2) });

    const response = await searchEvents({ minPrice: '900.50', maxPrice: '1250.50' });

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([cheap.id, rich.id]);
  });

  it('leaves out an event a price bound steps past', async () => {
    await createEvent({ eventCode: 'RICH', ticketPrice: '1250.50', startsAt: UPCOMING });

    const response = await searchEvents({ minPrice: '1250.51' });

    expect(response.status).toBe(200);
    expect(eventsOf(response)).toEqual([]);
  });

  it('compares a one-decimal bound with the two-decimal price it equals', async () => {
    const rich = await createEvent({
      eventCode: 'RICH',
      ticketPrice: '1250.50',
      startsAt: UPCOMING,
    });

    const atLeast = await searchEvents({ minPrice: '1250.5' });
    const atMost = await searchEvents({ maxPrice: '1250.5' });

    expect(atLeast.status).toBe(200);
    expect(idsOf(atLeast)).toEqual([rich.id]);
    expect(atMost.status).toBe(200);
    expect(idsOf(atMost)).toEqual([rich.id]);
  });

  it('treats minPrice=0 as no lower bound', async () => {
    const cheap = await createEvent({
      eventCode: 'CHEAP',
      ticketPrice: '0.50',
      startsAt: UPCOMING,
    });
    const rich = await createEvent({
      eventCode: 'RICH',
      ticketPrice: '1250.50',
      startsAt: startAfter(1),
    });

    const response = await searchEvents({ minPrice: '0' });

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([cheap.id, rich.id]);
  });

  it('answers an empty list for maxPrice=0, because prices are positive', async () => {
    await createEvent({ eventCode: 'CHEAP', ticketPrice: '0.50', startsAt: UPCOMING });

    const response = await searchEvents({ maxPrice: '0' });

    expect(response.status).toBe(200);
    expect(dataOf<{ events: readonly unknown[] }>(response)).toEqual({ events: [] });
  });

  it('surfaces a past event when dateFrom is explicit and in the past', async () => {
    const started = await createEvent({ eventCode: 'STARTED', startsAt: STARTED });

    const response = await searchEvents({ dateFrom: '2019-01-01T00:00:00.000Z' });

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([started.id]);
  });

  it('surfaces a past event when dateTo alone is in the past', async () => {
    const started = await createEvent({ eventCode: 'STARTED', startsAt: STARTED });
    await createEvent({ eventCode: 'UPCOMING', startsAt: UPCOMING });

    const response = await searchEvents({ dateTo: '2021-01-01T00:00:00.000Z' });

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([started.id]);
  });

  it('combines the filters with AND', async () => {
    await createEvent({
      eventCode: 'ROCK-NIGHT',
      name: 'Rock Night Live',
      venue: 'Sunshine Arena',
      ticketPrice: '1250.50',
      startsAt: UPCOMING,
    });
    const jazz = await createEvent({
      eventCode: 'WINTER-JAZZ',
      name: 'Winter Jazz',
      venue: 'Blue Note Hall',
      ticketPrice: '900.50',
      startsAt: startAfter(1),
    });

    const response = await searchEvents({
      name: 'jazz',
      venue: 'blue note',
      category: 'CONCERT',
      minPrice: '500',
    });

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([jazz.id]);
  });

  it('answers an empty list when a filter combination matches nothing', async () => {
    await createEvent({
      eventCode: 'WINTER-JAZZ',
      name: 'Winter Jazz',
      venue: 'Blue Note Hall',
      startsAt: UPCOMING,
    });

    const response = await searchEvents({ name: 'jazz', venue: 'sunshine' });

    expect(response.status).toBe(200);
    expect(dataOf<{ events: readonly unknown[] }>(response)).toEqual({ events: [] });
  });

  it('never returns a cancelled event, however well it matches', async () => {
    await createEvent({
      eventCode: 'ROCK-CANCELLED',
      name: 'Rock Night Live',
      status: 'CANCELLED',
      startsAt: startAfter(1),
    });
    const rock = await createEvent({
      eventCode: 'ROCK-NIGHT',
      name: 'Rock Night Live',
      startsAt: UPCOMING,
    });

    const response = await searchEvents({ name: 'rock' });

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([rock.id]);
  });

  it('leaves out an already-started event when no date bound is given', async () => {
    await createEvent({ eventCode: 'ROCK-STARTED', name: 'Rock Night Live', startsAt: STARTED });
    const rock = await createEvent({
      eventCode: 'ROCK-NIGHT',
      name: 'Rock Night Live',
      startsAt: UPCOMING,
    });

    const response = await searchEvents({ name: 'rock' });

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([rock.id]);
  });

  it('orders the results by start date, soonest first', async () => {
    const last = await createEvent({ eventCode: 'LAST', startsAt: startAfter(2) });
    const first = await createEvent({ eventCode: 'FIRST', startsAt: startAfter(0) });
    const middle = await createEvent({ eventCode: 'MIDDLE', startsAt: startAfter(1) });

    const response = await searchEvents({ name: 'summer' });

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([first.id, middle.id, last.id]);
    expect(eventsOf(response).map((event) => event.startsAt)).toEqual([
      first.startsAt.toISOString(),
      middle.startsAt.toISOString(),
      last.startsAt.toISOString(),
    ]);
  });

  it('answers each event in the contract the other event endpoints use', async () => {
    const stored = await createEvent({
      eventCode: 'ROCK-NIGHT',
      ticketPrice: '1250.75',
      totalSeats: 40,
      startsAt: UPCOMING,
    });

    const response = await searchEvents({ name: 'summer' });

    expect(response.status).toBe(200);

    const [listed] = eventsOf(response);

    expect(Object.keys(listed).sort()).toEqual(EVENT_FIELDS);
    expect(listed.id).toBe(stored.id);
    expect(listed.eventCode).toBe('ROCK-NIGHT');
    expect(listed.status).toBe('ACTIVE');
    expect(listed.seatsAvailable).toBe(40);
    expect(listed.ticketPrice).toBe(1250.75);
    expect(typeof listed.ticketPrice).toBe('number');
    expect(listed.startsAt).toBe(UPCOMING.toISOString());
    expect(listed.cancelledAt).toBeNull();
    expect(listed.createdAt).toBe(stored.createdAt.toISOString());
  });

  it('refuses a request with no token', async () => {
    await createEvent({ eventCode: 'UPCOMING', startsAt: UPCOMING });

    const response = await searchEvents({}, null);

    expect(response.status).toBe(401);
    expect(failureOf(response).error.code).toBe('UNAUTHENTICATED');
    expect(response.body).not.toHaveProperty('data');
  });

  it('answers a normal user and an admin alike', async () => {
    const upcoming = await createEvent({ eventCode: 'UPCOMING', startsAt: UPCOMING });

    const asUser = await searchEvents({ name: 'summer' }, tokenFor('USER'));
    const asAdmin = await searchEvents({ name: 'summer' }, tokenFor('ADMIN'));

    expect(asUser.status).toBe(200);
    expect(asAdmin.status).toBe(200);
    expect(idsOf(asUser)).toEqual([upcoming.id]);
    expect(idsOf(asAdmin)).toEqual(idsOf(asUser));
  });

  it('refuses an unknown category', async () => {
    expect(await fieldsRefused({ category: 'WORKSHOP' })).toEqual(['category']);
  });

  it('refuses a category in the wrong casing', async () => {
    expect(await fieldsRefused({ category: 'concert' })).toEqual(['category']);
  });

  it('refuses a malformed date', async () => {
    expect(await fieldsRefused({ dateFrom: 'yesterday' })).toEqual(['dateFrom']);
  });

  it('refuses a date that names a day rather than an instant', async () => {
    expect(await fieldsRefused({ dateTo: '2027-03-14' })).toEqual(['dateTo']);
  });

  it('refuses a non-numeric price', async () => {
    expect(await fieldsRefused({ minPrice: 'cheap' })).toEqual(['minPrice']);
  });

  it('refuses a negative price bound', async () => {
    expect(await fieldsRefused({ maxPrice: '-1' })).toEqual(['maxPrice']);
  });

  it('refuses a price with more than two decimals', async () => {
    expect(await fieldsRefused({ maxPrice: '10.999' })).toEqual(['maxPrice']);
  });

  it('refuses an empty name fragment', async () => {
    expect(await fieldsRefused({ name: '   ' })).toEqual(['name']);
  });

  it('refuses an unknown query parameter', async () => {
    expect(await fieldsRefused({ includePast: 'true' })).toEqual(['includePast']);
  });

  it('refuses a dateFrom after dateTo, naming the closing bound', async () => {
    const fields = await fieldsRefused({
      dateFrom: '2027-06-01T10:00:00.000Z',
      dateTo: '2027-05-01T10:00:00.000Z',
    });

    expect(fields).toEqual(['dateTo']);
  });

  it('refuses a minPrice greater than maxPrice, naming the closing bound', async () => {
    expect(await fieldsRefused({ minPrice: '1000', maxPrice: '900' })).toEqual(['maxPrice']);
  });

  it('refuses a parameter sent twice', async () => {
    expect(await fieldsRefused('name=Rock&name=Jazz')).toEqual(['name']);
  });
});
