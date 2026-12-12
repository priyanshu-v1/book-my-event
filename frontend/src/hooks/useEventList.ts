import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { listEvents, searchEvents } from '../api/events';
import type { EventSearchFilters } from '../types/event';

/**
 * The event list, as a screen reads it (`specs/06-frontend-app.md`, "Data layer" 4, "Query keys" and
 * "Dashboard and search" 1).
 *
 * With no filter supplied the screen is reading the plain upcoming list — the read `specs/03` gives
 * every role — and the moment one is supplied it reads the search of `specs/04` instead, keyed by the
 * filters it was made with, so each set of filters caches separately. Both sit under one `['events']`
 * root, so a write that refreshes the event lists can aim at all of them at once.
 *
 * Whatever is on screen stays there while the next answer is on its way: a filter typed a character
 * at a time would otherwise redraw the grid as placeholder cards on every keystroke.
 */
export function useEventList(filters: EventSearchFilters = {}) {
  const searching = Object.keys(filters).length > 0;

  return useQuery({
    queryKey: searching ? ['events', 'search', filters] : ['events'],
    queryFn: searching ? () => searchEvents(filters) : listEvents,
    placeholderData: keepPreviousData,
  });
}

