import type { Event, EventCreateBody, EventSearchFilters, EventUpdateBody } from '../types/event';
import { request } from './client';

/**
 * The event endpoints (`specs/03-events.md`), as the calls the rest of the app makes.
 *
 * The upcoming list is the read every signed-in visitor may make, and it carries no parameters of
 * its own: `specs/03` defines it as the active events that have not started, soonest first. The
 * search beside it (`specs/04-event-search.md`) reads the same events narrowed by the filters it was
 * given, and carries only the ones that were supplied, because a parameter left out is no filter at
 * all.
 *
 * The four writes are the admin screens' own (`specs/06`, "Admin screens"): an event is created,
 * replaced, cancelled, and topped up. Cancelling an event is not a quiet write — `specs/05`'s
 * cascade cancels the bookings it had sold — and the seats a top-up raises are the capacity moving,
 * which is why it is the one path that moves it.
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

/** Creates an event, answering the event the API created (`specs/03`, "Create"). */
export async function createEvent(body: EventCreateBody): Promise<Event> {
  const { event } = await request<{ event: Event }>('/events', { method: 'POST', body });

  return event;
}

/** Replaces an event's editable fields, answering it as the API left it (`specs/03`, "Update"). */
export async function updateEvent(eventId: string, body: EventUpdateBody): Promise<Event> {
  const { event } = await request<{ event: Event }>(`/events/${eventId}`, { method: 'PUT', body });

  return event;
}

/**
 * Cancels an event, answering it as the API left it (`specs/03`, "Cancel"). It is the logical
 * delete `specs/03` describes: the row survives, and the bookings the event had sold are cancelled
 * with it (`specs/05`, the cascade).
 */
export async function cancelEvent(eventId: string): Promise<Event> {
  const { event } = await request<{ event: Event }>(`/events/${eventId}`, { method: 'DELETE' });

  return event;
}

/** Raises an event's capacity and its seats available by `seats` (`specs/05`, "Adding seats"). */
export async function addSeats(eventId: string, seats: number): Promise<Event> {
  const { event } = await request<{ event: Event }>(`/events/${eventId}/add-seats`, {
    method: 'POST',
    body: { seats },
  });

  return event;
}
