import type { Event, EventSearchFilters } from '../types/event';
import { request } from './client';

/**
 * The event endpoints (`specs/03-events.md`), as the calls the rest of the app makes.
 *
 * The upcoming list is the read every signed-in visitor may make, and it carries no parameters of
 * its own: `specs/03` defines it as the active events that have not started, soonest first. The
 * search beside it (`specs/04-event-search.md`) reads the same events narrowed by the filters it was
 * given, and carries only the ones that were supplied, because a parameter left out is no filter at
 * all.
 */
export async function listEvents(): Promise<Event[]> {
  const { events } = await request<{ events: Event[] }>('/events');

  return events;
}

/**
 * The search, as the filters the visitor supplied (`specs/04-event-search.md`). At least one is
 * always supplied: a screen with nothing to filter on is reading the plain list above, not asking
 * for an empty search.
 */
export async function searchEvents(filters: EventSearchFilters): Promise<Event[]> {
  const { events } = await request<{ events: Event[] }>(`/events/search?${queryOf(filters)}`);

  return events;
}

/** The filters as a query string, each spelled as the endpoint reads it. */
function queryOf(filters: EventSearchFilters): string {
  const query = new URLSearchParams();

  for (const [parameter, value] of Object.entries(filters)) {
    if (value !== undefined) {
      query.set(parameter, value);
    }
  }

  return query.toString();
}
