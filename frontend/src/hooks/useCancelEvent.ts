import { useMutation, useQueryClient } from '@tanstack/react-query';

import { cancelEvent } from '../api/events';
import { refreshEventListsAndBookings } from './queryKeys';

/**
 * Cancelling an event (`specs/06-frontend-app.md`, "Invalidation").
 *
 * Cancelling is not a quiet write: the event leaves the lists that show it, and `specs/05`'s
 * cascade cancels every booking it had sold, so the caller's own bookings have changed too. Both
 * lists are therefore refreshed from one statement, the pair `queryKeys.ts` states for the writes
 * that move them.
 *
 * A refused cancellation refreshes nothing ("Business rules" 8): the confirmation stays open with
 * the API's message, and both lists are left as they were. The refresh is called from `onSuccess`
 * alone.
 */
export function useCancelEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (eventId: string) => cancelEvent(eventId),
    onSuccess: () => refreshEventListsAndBookings(queryClient),
  });
}
