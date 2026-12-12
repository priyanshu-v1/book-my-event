import request from 'supertest';

import { dataOf } from './response.js';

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
