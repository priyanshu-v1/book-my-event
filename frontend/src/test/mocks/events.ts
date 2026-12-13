import { HttpResponse } from 'msw';

import type { ApiSuccess } from '../../types/api';
import type { Event } from '../../types/event';
import { TEST_API_BASE_URL } from './handlers';

/**
 * The event endpoints the admin suites exercise (`specs/03-events.md`, `specs/05-bookings.md`), as
 * the addresses the resource module calls and the answers the API gives.
 *
 * The base URL and the envelope live in `handlers.ts`; what each of these endpoints is called, and
 * what it answers with, live here, because more than one suite reads them — the admin list cancels
 * an event and tops it up, the create form writes one, and the edit form replaces one. A suite
 * still states its own recorder for the request it is about: whether the request was made, what it
 * carried and how often are that case's own questions, so it builds its handler from these
 * addresses rather than being handed one.
 *
 * The list the admin screens read is `GET /api/events`, which the harness already answers for every
 * suite; `DashboardPage.test.tsx` keeps its own spelling of that address and of the search's. Only
 * the one event list is answered here as well, because a suite that edits an event of its own has
 * to answer that read with the event it is about.
 */

/** The events collection: the list `GET /api/events` answers, and the address a create posts to. */
export function eventsUrl(): string {
  return `${TEST_API_BASE_URL}/events`;
}

/** One event: what `PUT /api/events/:id` replaces and `DELETE /api/events/:id` cancels. */
export function eventUrl(eventId: string): string {
  return `${TEST_API_BASE_URL}/events/${eventId}`;
}

/** Where `POST /api/events/:id/add-seats` raises an event's capacity (`specs/05`, Adding seats). */
export function addSeatsUrl(eventId: string): string {
  return `${TEST_API_BASE_URL}/events/${eventId}/add-seats`;
}

/** The event list, as `GET /api/events` answers it: `data.events`. */
export function eventsAnswer(events: Event[]) {
  return HttpResponse.json({
    success: true,
    data: { events },
  } satisfies ApiSuccess<{ events: Event[] }>);
}

/** One event read, written, replaced or cancelled, as each of those endpoints answers it. */
export function eventAnswer(event: Event, status: number) {
  return HttpResponse.json(
    { success: true, data: { event } } satisfies ApiSuccess<{ event: Event }>,
    { status },
  );
}
