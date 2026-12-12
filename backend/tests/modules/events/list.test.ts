import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { app } from '../../helpers/app.js';
import { tokenFor } from '../../helpers/auth.js';
import { useTestDatabase } from '../../helpers/database.js';
import { eventsOf } from '../../helpers/events.js';
import { createEvent as seedEvent } from '../../helpers/factories.js';
import { dataOf, failureOf } from '../../helpers/response.js';

useTestDatabase();

/**
 * `GET /api/events` (`specs/03-events.md`, List).
 *
 * The endpoint is the dashboard: what a signed-in caller sees before narrowing anything, so it must
 * answer the upcoming active events and nothing else — no cancelled event, no event that has already
 * started — soonest first. The suite drives the real app over HTTP and seeds through the factory
 * rather than through `POST /api/events`, so a case about visibility never depends on creation
 * working.
 *
 * Two subjects belong to other suites: the update and cancellation endpoints, and the guard's own
 * behaviour with a malformed or expired token (`authorization.test.ts`).
 */

/** A start date comfortably in the future, which is the factory's default. */
const UPCOMING = new Date('2027-03-14T18:30:00.000Z');

/** A start date comfortably in the past: the event has started, so it is no longer upcoming. */
const STARTED = new Date('2020-01-01T00:00:00.000Z');

/**
 * How far either side of the boundary the near-boundary events sit.
 *
 * An event starting exactly now cannot be pinned from outside the request — the server reads its own
 * clock while answering — so the boundary is approached from a few seconds away instead. Seeding and
 * one request take milliseconds, so no slow test is anywhere near crossing that margin.
 */
const BOUNDARY_MARGIN_MS = 5_000;

/** The fields `specs/03` says an event response carries, which a listed event must carry too. */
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

/** Calls `GET /api/events` as a normal user, unless a case hands over another token or none. */
function listEvents(token: string | null = tokenFor('USER')) {
  const call = request(app).get('/api/events');

  return token === null ? call : call.set('Authorization', `Bearer ${token}`);
}

/** The ids of the events a response lists, in the order it lists them. */
function idsOf(response: request.Response): readonly string[] {
  return eventsOf(response).map((event) => event.id);
}

describe('GET /api/events', () => {
  it('lists the upcoming active events', async () => {
    const sooner = await seedEvent({ eventCode: 'SOONER', startsAt: UPCOMING });
    const later = await seedEvent({
      eventCode: 'LATER',
      startsAt: new Date('2027-08-01T09:00:00.000Z'),
    });

    const response = await listEvents();

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([sooner.id, later.id]);
  });

  it('leaves out an event that has already started', async () => {
    await seedEvent({ eventCode: 'STARTED', startsAt: STARTED });
    const upcoming = await seedEvent({ eventCode: 'UPCOMING', startsAt: UPCOMING });

    const response = await listEvents();

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([upcoming.id]);
  });

  it('leaves out an event that started moments ago', async () => {
    const justStarted = await seedEvent({
      eventCode: 'JUST-STARTED',
      startsAt: new Date(Date.now() - BOUNDARY_MARGIN_MS),
    });
    const startingSoon = await seedEvent({
      eventCode: 'STARTING-SOON',
      startsAt: new Date(Date.now() + BOUNDARY_MARGIN_MS),
    });

    const response = await listEvents();

    expect(response.status).toBe(200);
    expect(idsOf(response)).not.toContain(justStarted.id);
    expect(idsOf(response)).toEqual([startingSoon.id]);
  });

  it('lists an event that starts moments from now', async () => {
    const startingSoon = await seedEvent({
      eventCode: 'STARTING-SOON',
      startsAt: new Date(Date.now() + BOUNDARY_MARGIN_MS),
    });

    const response = await listEvents();

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([startingSoon.id]);
  });

  it('leaves out a cancelled event even when it is upcoming', async () => {
    await seedEvent({ eventCode: 'WITHDRAWN', status: 'CANCELLED', startsAt: UPCOMING });
    const upcoming = await seedEvent({ eventCode: 'UPCOMING', startsAt: UPCOMING });

    const response = await listEvents();

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([upcoming.id]);
  });

  it('leaves out a cancelled event that has already started', async () => {
    await seedEvent({ eventCode: 'WITHDRAWN', status: 'CANCELLED', startsAt: STARTED });

    const response = await listEvents();

    expect(response.status).toBe(200);
    expect(eventsOf(response)).toEqual([]);
  });

  it('orders the events by start date, soonest first', async () => {
    const last = await seedEvent({
      eventCode: 'LAST',
      startsAt: new Date('2027-09-01T10:00:00.000Z'),
    });
    const first = await seedEvent({
      eventCode: 'FIRST',
      startsAt: new Date('2027-04-01T10:00:00.000Z'),
    });
    const middle = await seedEvent({
      eventCode: 'MIDDLE',
      startsAt: new Date('2027-06-01T10:00:00.000Z'),
    });

    const response = await listEvents();

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([first.id, middle.id, last.id]);
    expect(eventsOf(response).map((event) => event.startsAt)).toEqual([
      '2027-04-01T10:00:00.000Z',
      '2027-06-01T10:00:00.000Z',
      '2027-09-01T10:00:00.000Z',
    ]);
  });

  it('lists a sold-out event, which only booking refuses', async () => {
    const soldOut = await seedEvent({
      eventCode: 'SOLD-OUT',
      startsAt: UPCOMING,
      totalSeats: 5,
      seatsAvailable: 0,
    });

    const response = await listEvents();

    expect(response.status).toBe(200);
    expect(idsOf(response)).toEqual([soldOut.id]);
    expect(eventsOf(response)[0].seatsAvailable).toBe(0);
  });

  it('answers an empty list when nothing is upcoming', async () => {
    await seedEvent({ eventCode: 'STARTED', startsAt: STARTED });

    const response = await listEvents();

    expect(response.status).toBe(200);
    expect(dataOf<{ events: readonly unknown[] }>(response)).toEqual({ events: [] });
  });

  it('answers each event in the contract the single-event endpoints use', async () => {
    const stored = await seedEvent({
      eventCode: 'UPCOMING',
      startsAt: UPCOMING,
      ticketPrice: '1250.75',
      totalSeats: 40,
    });

    const response = await listEvents();

    expect(response.status).toBe(200);

    const [listed] = eventsOf(response);

    expect(Object.keys(listed).sort()).toEqual(EVENT_FIELDS);
    expect(listed.id).toBe(stored.id);
    expect(listed.eventCode).toBe('UPCOMING');
    expect(listed.status).toBe('ACTIVE');
    expect(listed.seatsAvailable).toBe(40);
    expect(listed.ticketPrice).toBe(1250.75);
    expect(typeof listed.ticketPrice).toBe('number');
    expect(listed.startsAt).toBe(UPCOMING.toISOString());
    expect(listed.cancelledAt).toBeNull();
    expect(listed.createdAt).toBe(stored.createdAt.toISOString());
  });

  it('refuses a request with no token', async () => {
    await seedEvent({ eventCode: 'UPCOMING', startsAt: UPCOMING });

    const response = await listEvents(null);

    expect(response.status).toBe(401);
    expect(failureOf(response).error.code).toBe('UNAUTHENTICATED');
    expect(response.body).not.toHaveProperty('data');
  });

  it('answers a normal user and an admin alike', async () => {
    const upcoming = await seedEvent({ eventCode: 'UPCOMING', startsAt: UPCOMING });

    const asUser = await listEvents(tokenFor('USER'));
    const asAdmin = await listEvents(tokenFor('ADMIN'));

    expect(asUser.status).toBe(200);
    expect(asAdmin.status).toBe(200);
    expect(idsOf(asUser)).toEqual([upcoming.id]);
    expect(idsOf(asAdmin)).toEqual(idsOf(asUser));
  });
});
