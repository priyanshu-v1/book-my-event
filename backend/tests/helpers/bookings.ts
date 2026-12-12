import request from 'supertest';
import { expect } from 'vitest';

import { prisma } from '../../src/database/prisma.js';
import type { Booking } from '../../src/generated/prisma/client.js';
import { app } from './app.js';
import { dataOf } from './response.js';

/**
 * The booking feature's test vocabulary (`specs/05-bookings.md`), stated once for the booking suites.
 *
 * Five things live here because every booking suite needs them and none of them belongs to a single
 * endpoint: the contract a booking response carries, the request bodies a case starts from, the
 * calls the endpoints answer, the rows those calls leave behind, and the assertion that a row was
 * left alone. A suite states the case it is about —
 * `postBooking(event.id, token, { tickets: 0 })` — and reads the outcome through these, so no suite
 * re-describes the contract or the caller convention.
 */

/**
 * The event summary a booking carries (`specs/05-bookings.md`).
 *
 * It is deliberately not the whole event: a booking answers with what its owner needs to recognise
 * the event — where and when it is, and its code — so the seats and the status stay on the event
 * contract in `helpers/events.ts`.
 */
export interface BookingEventSummary {
  readonly id: string;
  readonly eventCode: string;
  readonly name: string;
  readonly venue: string;
  readonly startsAt: string;
  readonly category: string;
}

/**
 * The booking shape `data.booking` carries (`specs/05-bookings.md`).
 *
 * The contract is stated once, because the booking suites read the same object: the entity of
 * `specs/01-data-model.md`, with money as a JSON number and every timestamp as an ISO-8601 string
 * (`specs/00`). `cancelledAt` is not part of it — a cancelled booking says so through `status`.
 */
export interface PublicBooking {
  readonly id: string;
  readonly tickets: number;
  readonly totalPrice: number;
  readonly bookedAt: string;
  readonly status: string;
  readonly userId: string;
  readonly event: BookingEventSummary;
}

/**
 * The fields the booking contract names, which every booking response carries and no others.
 *
 * Sorted, so a case can compare it with `Object.keys(booking).sort()`: a column added to the schema
 * without a decision to publish it then fails the suites that assert the contract instead of leaking
 * into a response unnoticed.
 */
export const BOOKING_FIELDS: readonly string[] = [
  'bookedAt',
  'event',
  'id',
  'status',
  'tickets',
  'totalPrice',
  'userId',
];

/** The fields of the event summary a booking carries, sorted like `BOOKING_FIELDS`. */
export const BOOKING_EVENT_FIELDS: readonly string[] = [
  'category',
  'eventCode',
  'id',
  'name',
  'startsAt',
  'venue',
];

/** A booking that is valid in every field, before a case spoils one of them. */
export const VALID_BOOKING = { tickets: 2 };

/** A seat top-up that is valid in every field, before a case spoils one of them. */
export const VALID_ADD_SEATS = { seats: 5 };

/** The booking a success response carries. */
export function bookingOf(response: request.Response): PublicBooking {
  return dataOf<{ booking: PublicBooking }>(response).booking;
}

/** The bookings a list response carries, named inside `data` (`specs/00` allows no bare array). */
export function bookingsOf(response: request.Response): readonly PublicBooking[] {
  return dataOf<{ bookings: readonly PublicBooking[] }>(response).bookings;
}

/**
 * Calls `POST /api/events/:id/book` with the token the case is about.
 *
 * The token is required rather than defaulted, unlike the event helpers: a booking names the caller
 * as a row (`bookings.user_id` is a foreign key), so a token signed for the helper's throwaway id
 * would be a foreign-key violation dressed up as a server fault. A case passes
 * `tokenFor('USER', user.id)` — or `null` for the request that carries no token at all.
 */
export function postBooking(
  eventId: string,
  token: string | null,
  body: Record<string, unknown> = VALID_BOOKING,
) {
  return withToken(request(app).post(`/api/events/${eventId}/book`).send(body), token);
}

/**
 * Calls `POST /api/events/:id/add-seats` with the token the case is about.
 *
 * The token is required rather than defaulted, as it is for the other booking calls, and here the
 * role it carries is the point: this is an admin action, so a case states the admin who tops the
 * event up and the normal user who is refused. `null` is the request that carries none.
 */
export function addSeats(
  eventId: string,
  token: string | null,
  body: Record<string, unknown> = VALID_ADD_SEATS,
) {
  return withToken(request(app).post(`/api/events/${eventId}/add-seats`).send(body), token);
}

/** The call with the caller's token attached; `null` is the request that carries none. */
function withToken(call: request.Test, token: string | null) {
  return token === null ? call : call.set('Authorization', `Bearer ${token}`);
}

/**
 * Calls `GET /api/bookings/me` with the token the case is about.
 *
 * The token is required rather than defaulted, as `postBooking`'s is, though for the opposite
 * reason: a booking names its caller as a row the database checks, while this endpoint only asks
 * which rows to read — so a token signed for an id nothing owns would quietly answer an empty list
 * and let a case that forgot the caller pass. `null` is the request that carries none.
 */
export function getMyBookings(token: string | null) {
  return withToken(request(app).get('/api/bookings/me'), token);
}

/**
 * Calls `POST /api/bookings/:id/cancel` with the token the case is about.
 *
 * The token is required rather than defaulted, as it is for the other booking calls, because this
 * endpoint decides whether the caller owns the booking: a token signed for an id that owns nothing
 * would be a 403 the case never meant to assert. `null` is the request that carries none.
 */
export function cancelBooking(bookingId: string, token: string | null) {
  return withToken(request(app).post(`/api/bookings/${bookingId}/cancel`), token);
}

/** The booking stored under `id`, so a case can assert what was written as well as what came back. */
export function storedBooking(id: string) {
  return prisma.booking.findUniqueOrThrow({ where: { id } });
}

/**
 * How many bookings exist, which is how a refused request proves it wrote none — a booking created
 * without the event's seats moving would otherwise pass a check of the seats alone.
 */
export function bookingCount() {
  return prisma.booking.count();
}

/**
 * Asserts the booking a request must not have touched still holds every field the last write left.
 *
 * The field list is one contract: a booking is read the same way wherever it must have been left
 * alone. `status` and `cancelledAt` are the witnesses that matter most — a refusal that cancelled
 * anything, or a cascade that reached a booking it had to leave alone, would have moved one of
 * them — `tickets` and `totalPrice` are checked because the snapshot rule (`specs/05`, business
 * rule 3) has to survive a refusal too, and `updatedAt` is what proves no write reached the row at
 * all, which is how a second cascade is told apart from a first.
 */
export async function expectBookingUntouched(id: string, before: Booking): Promise<void> {
  const after = await storedBooking(id);

  expect(after.userId).toBe(before.userId);
  expect(after.eventId).toBe(before.eventId);
  expect(after.tickets).toBe(before.tickets);
  expect(after.totalPrice.toFixed(2)).toBe(before.totalPrice.toFixed(2));
  expect(after.bookedAt).toEqual(before.bookedAt);
  expect(after.status).toBe(before.status);
  expect(after.cancelledAt).toEqual(before.cancelledAt);
  expect(after.updatedAt).toEqual(before.updatedAt);
}
