import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createEvent } from '../api/events';
import type { EventCreateBody } from '../types/event';
import { refreshEventLists } from './queryKeys';

/**
 * Creating an event (`specs/06-frontend-app.md`, "Invalidation" and "Admin screens" 6).
 *
 * The write is the API's, and what the administrator sees afterwards is its answer: a success
 * refreshes the event lists, so the new event is visible on the list the form handed them back to
 * without a reload. That is the one list a create affects, and it is stated for it in
 * `queryKeys.ts`.
 *
 * A refused create refreshes nothing, because a write that was refused changed nothing it did not
 * cause ("Business rules" 8); the form shows what the API said and keeps what the administrator
 * typed. The refresh is called from `onSuccess` and from nowhere else.
 */
export function useCreateEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: EventCreateBody) => createEvent(body),
    onSuccess: () => refreshEventLists(queryClient),
  });
}
