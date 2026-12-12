import type { Event } from '../types/event';
import { request } from './client';

/**
 * The event endpoints (`specs/03-events.md`), as the calls the rest of the app makes.
 *
 * The upcoming list is the read every signed-in visitor may make, and it carries no parameters of
 * its own: `specs/03` defines it as the active events that have not started, soonest first. The
 * search beside it (`specs/04-event-search.md`) arrives with the filter bar that asks for it.
 */
export async function listEvents(): Promise<Event[]> {
  const { events } = await request<{ events: Event[] }>('/events');

  return events;
}
