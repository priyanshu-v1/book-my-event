import { useMutation, useQueryClient } from '@tanstack/react-query';

import { updateEvent } from '../api/events';
import type { EventUpdateBody } from '../types/event';
import { refreshEventLists } from './queryKeys';

/** One replacement: the event it rewrites, and the fields it replaces it with. */
interface EventChange {
  eventId: string;
  body: EventUpdateBody;
}

/**
 * Replacing an event's editable fields (`specs/06-frontend-app.md`, "Invalidation").
 *
 * A replacement changes what the event lists state, so a success refreshes them — which is what
 * makes the change visible on the list the form handed the administrator back to, and on every
 * other list the app was holding, since the lists share one root (`queryKeys.ts`). The caller's own
 * bookings are deliberately left alone: "Invalidation" gives an update the event lists, and a
 * booking list is re-read by its own screen rather than by every write that might touch it.
 *
 * A refused replacement refreshes nothing ("Business rules" 8), and the refresh is called from
 * `onSuccess` alone.
 */
export function useUpdateEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventId, body }: EventChange) => updateEvent(eventId, body),
    onSuccess: () => refreshEventLists(queryClient),
  });
}
