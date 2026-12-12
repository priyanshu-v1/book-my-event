import { HttpResponse, http } from 'msw';

import type { ApiErrorBody, ApiFailure, ApiSuccess } from '../../types/api';
import type { Session, User } from '../../types/auth';
import type { Event } from '../../types/event';

/**
 * The API the suite runs against, and the endpoints the suites exercise (`specs/06`, "Testing").
 *
 * The base URL and the handlers live here rather than in each suite, because the suite has to be
 * deterministic: the harness gives the app one address and these handlers describe what answers it,
 * so no test depends on the developer's `frontend/.env`. They are built on the contract types the
 * app reads, so a handler cannot drift from the specs, and a case states a refusal by adding a
 * handler of its own for the duration of one test.
 */
export const TEST_API_BASE_URL = 'http://localhost:4000/api';

/** The account a login answers with. */
export const TEST_USER: User = {
  id: '3f2a1c88-6b0e-4c1e-9d5b-6a7c8d9e0f11',
  name: 'Ada Lovelace',
  email: 'ada@bookmyevent.test',
  role: 'USER',
  createdAt: '2026-12-01T09:00:00.000Z',
};

/** The account the admin screens are for. */
export const TEST_ADMIN: User = {
  id: 'b0f6a3d4-2c5e-4a7b-8f9d-1e2c3b4a5d6e',
  name: 'Grace Hopper',
  email: 'grace@bookmyevent.test',
  role: 'ADMIN',
  createdAt: '2026-12-01T09:00:00.000Z',
};

/** What a successful login answers with: the token and the user it belongs to. */
export const TEST_SESSION: Session = { token: 'test-access-token', user: TEST_USER };

/** The same answer for an administrator. */
export const TEST_ADMIN_SESSION: Session = { token: 'test-admin-access-token', user: TEST_ADMIN };

/** A day, so a fixture's start date can sit plainly in the future. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** An instant `days` from now, read once when the harness loads. */
function upcomingInstant(days: number): string {
  return new Date(Date.now() + days * DAY_MS).toISOString();
}

/**
 * One upcoming event, as `data.events` reports it (`specs/03-events.md`).
 *
 * Its start date is read from the clock rather than written down, because the API answers only
 * events that have not started: a suite that lists this event would otherwise begin failing on a
 * date rather than on a change to the app.
 */
export const TEST_EVENT: Event = {
  id: '7c1d0f2a-5b4e-4d3c-8a19-2f6e7b8c9d01',
  eventCode: 'ROCK-NIGHT',
  name: 'Rock Night Live',
  venue: 'Nehru Centre, Mumbai',
  category: 'CONCERT',
  startsAt: upcomingInstant(30),
  ticketPrice: 1250.5,
  totalSeats: 200,
  seatsAvailable: 3,
  status: 'ACTIVE',
  cancelledAt: null,
  createdAt: '2026-12-01T09:00:00.000Z',
  updatedAt: '2026-12-01T09:00:00.000Z',
};

/**
 * The refusal the API would answer with, in the envelope's own shape.
 *
 * A case that states a refusal builds its response here, the way the client reads it back: the error
 * body and the status it is reported with. The envelope is then written once, and a code that is not
 * one of `specs/00`'s is a compile error rather than a handler that quietly drifts from the app.
 */
export function refusal(body: ApiErrorBody, status: number) {
  return HttpResponse.json({ success: false, error: body } satisfies ApiFailure, { status });
}

export const handlers = [
  http.post(`${TEST_API_BASE_URL}/auth/login`, () =>
    HttpResponse.json({ success: true, data: TEST_SESSION } satisfies ApiSuccess<Session>),
  ),
  http.post(`${TEST_API_BASE_URL}/auth/register`, () =>
    HttpResponse.json(
      { success: true, data: { user: TEST_USER } } satisfies ApiSuccess<{ user: User }>,
      { status: 201 },
    ),
  ),
  http.get(`${TEST_API_BASE_URL}/events`, () =>
    HttpResponse.json({
      success: true,
      data: { events: [TEST_EVENT] },
    } satisfies ApiSuccess<{ events: Event[] }>),
  ),
];
