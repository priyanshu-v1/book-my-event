import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { listEvents, searchEvents } from '../api/events';
import type { EventSearchFilters } from '../types/event';
import { EVENT_LISTS_KEY } from './queryKeys';

/**
 * The event list, as a screen reads it (`specs/06-frontend-app.md`, "Data layer" 4, "Query keys" and
 * "Dashboard and search" 1).
 *
 * With no filter supplied the screen is reading the plain upcoming list — the read `specs/03` gives
 * every role — and the moment one is supplied it reads the search of `specs/04` instead, keyed by the
 * filters it was made with, so each set of filters caches separately. The search is keyed beside
 * the plain list rather than apart from it, which is what lets a booking write refresh every event
 * list at once: that pair, and the root it hangs from, is stated in `queryKeys.ts`.
 *
 * Whatever is on screen stays there while the next answer is on its way: a filter typed a character
 * at a time would otherwise redraw the grid as placeholder cards on every keystroke.
 */
export function useEventList(filters: EventSearchFilters = {}) {
  const searching = Object.keys(filters).length > 0;

  return useQuery({
    queryKey: searching ? [...EVENT_LISTS_KEY, 'search', filters] : EVENT_LISTS_KEY,
    queryFn: searching ? () => searchEvents(filters) : listEvents,
    placeholderData: keepPreviousData,
  });
}

