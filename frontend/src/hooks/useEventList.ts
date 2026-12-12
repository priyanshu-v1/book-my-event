import { useQuery } from '@tanstack/react-query';

import { listEvents } from '../api/events';

/**
 * The upcoming list, as a screen reads it (`specs/06-frontend-app.md`, "Data layer" 4 and "Query
 * keys").
 *
 * A screen asks for the events and renders what it is given: the request, the cache entry and the
 * refetch all live here, so no component holds a copy of server data. One key serves this one list;
 * the search, keyed by the filters it was made with, arrives with the filter bar that supplies it.
 */
export function useEventList() {
  return useQuery({
    queryKey: ['events'],
    queryFn: listEvents,
  });
}
