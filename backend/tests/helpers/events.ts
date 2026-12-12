import request from 'supertest';
import { expect } from 'vitest';

import { prisma } from '../../src/database/prisma.js';
import type { Event } from '../../src/generated/prisma/client.js';
import { app } from './app.js';
import { tokenFor } from './auth.js';
import { dataOf } from './response.js';

/**
 * The event feature's test vocabulary (`specs/03-events.md`, `specs/04-event-search.md`), stated once
 * for the event suites.
 *
 * Four things live here because every event suite needs them and none of them belongs to a single
 * endpoint: the contract an event response carries, the request bodies a case starts from, the calls
 * the endpoints answer, and the rows those calls leave behind. A suite states the case it is about —
 * `postEvent({ ...VALID_EVENT, ticketPrice: 0 })` — and reads the outcome through these, so no suite
 * re-describes the contract or the caller convention.
 */

/**
 * The event shape `data.event` carries (`specs/03-events.md`).
 *
 * The contract is stated once, because the four event suites and the booking suites that follow all
 * read the same object: the entity of `specs/01-data-model.md`, with money as a JSON number and every
 * timestamp as an ISO-8601 string (`specs/00`). `cancelledAt` is null while the event is active.
 */
export interface PublicEvent {
  readonly id: string;
  readonly eventCode: string;
  readonly name: string;
  readonly venue: string;
  readonly category: string;
  readonly startsAt: string;
  readonly ticketPrice: number;
  readonly totalSeats: number;
  readonly seatsAvailable: number;
  readonly status: string;
  readonly cancelledAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** The event a success response carries. */
export function eventOf(response: request.Response): PublicEvent {
  return dataOf<{ event: PublicEvent }>(response).event;
}

/** The events a list response carries, named inside `data` (`specs/00` allows no bare array). */
export function eventsOf(response: request.Response): readonly PublicEvent[] {
  return dataOf<{ events: readonly PublicEvent[] }>(response).events;
}

/**
 * The fields the event contract names, which every event response carries and no others.
 *
 * Sorted, so a case can compare it with `Object.keys(event).sort()`: a column added to the schema
 * without a decision to publish it then fails the suites that assert the contract instead of leaking
 * into a response unnoticed.
 */
export const EVENT_FIELDS: readonly string[] = [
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
 * A creation that is valid in every field, before a case spoils one of them.
 *
 * Its event code is the one the factory also writes by default, so a case about a duplicate can seed
 * the event that already holds it without inventing a value.
 */
export const VALID_EVENT = {
  eventCode: 'SUMMER-BEATS-2027',
  name: 'Summer Beats',
  venue: 'Sunshine Arena',
  category: 'CONCERT',
  startsAt: '2027-03-14T18:30:00.000Z',
  ticketPrice: 1250.75,
  totalSeats: 40,
};

/** An update that is valid in every field; `specs/03` keeps `totalSeats` out of `PUT`. */
export const VALID_UPDATE = {
  eventCode: 'WINTER-JAZZ-2027',
  name: 'Winter Jazz',
  venue: 'Blue Note Hall',
  category: 'CONCERT',
  startsAt: '2027-06-20T19:00:00.000Z',
  ticketPrice: 900.5,
};

/**
 * A well-formed identifier no event holds.
 *
 * The column is a UUID, so this is the "names no row" case; an id of the wrong shape never reaches
 * the database at all and is refused as bad input.
 */
export const UNKNOWN_ID = '0195f7c2-1d3a-7a4b-8f2e-9c0d1e2f3a4b';

/** Calls `POST /api/events` as an admin, unless a case hands over another token or none at all. */
export function postEvent(
  body: Record<string, unknown> = VALID_EVENT,
  token: string | null = tokenFor('ADMIN'),
) {
  return withToken(request(app).post('/api/events').send(body), token);
}

/** Calls `PUT /api/events/:id` as an admin, unless a case hands over another token or none at all. */
export function putEvent(
  id: string,
  body: Record<string, unknown> = VALID_UPDATE,
  token: string | null = tokenFor('ADMIN'),
) {
  return withToken(request(app).put(`/api/events/${id}`).send(body), token);
}

/** Calls `DELETE /api/events/:id` as an admin, unless a case hands over another token or none. */
export function deleteEvent(id: string, token: string | null = tokenFor('ADMIN')) {
  return withToken(request(app).delete(`/api/events/${id}`), token);
}

/** Calls `GET /api/events` as a normal user, unless a case hands over another token or none. */
export function getEvents(token: string | null = tokenFor('USER')) {
  return withToken(request(app).get('/api/events'), token);
}

/**
 * Calls `GET /api/events/search` as a normal user, unless a case hands over another token or none.
 *
 * The query is the filters a case is about — `{ name: 'rock' }` — or the raw query string, which is
 * the only way to spell a shape an object cannot, such as one parameter sent twice.
 */
export function searchEvents(
  query: Record<string, string> | string = {},
  token: string | null = tokenFor('USER'),
) {
  return withToken(request(app).get('/api/events/search').query(query), token);
}

/** The call with the caller's token attached; `null` is the request that carries none. */
function withToken(call: request.Test, token: string | null) {
  return token === null ? call : call.set('Authorization', `Bearer ${token}`);
}

/** The event stored under `id`, so a case can assert what was written as well as what came back. */
export function storedEvent(id: string) {
  return prisma.event.findUniqueOrThrow({ where: { id } });
}

/** The event stored under `eventCode`, which is how a case checks the code it sent was stored. */
export function storedEventByCode(eventCode: string) {
  return prisma.event.findUniqueOrThrow({ where: { eventCode } });
}

/** How many events exist — every one, or only those holding `eventCode`. */
export function eventCount(eventCode?: string) {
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
export async function expectUntouched(id: string, before: Event): Promise<void> {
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
