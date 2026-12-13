import { useMutation, useQueryClient } from '@tanstack/react-query';

import { addSeats } from '../api/events';
import { refreshEventLists } from './queryKeys';

/** One top-up: the event whose capacity moves, and how many seats to add. */
interface SeatTopUp {
  eventId: string;
  seats: number;
}

/**
 * Adding seats to an event (`specs/06-frontend-app.md`, "Invalidation").
 *
 * This is the one path a capacity moves (`specs/05`, "Adding seats"): the answer raises both
 * counters, so a success refreshes the event lists, which is where the administrator reads the new
 * capacity and the seats that came with it. The caller's own bookings are not refreshed, because
 * nothing about a booking changed.
 *
 * A refused top-up refreshes nothing ("Business rules" 8) — a capacity its column could not hold is
 * the API's 400, shown against the field it names — and the refresh is called from `onSuccess`
 * alone.
 */
export function useAddSeats() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventId, seats }: SeatTopUp) => addSeats(eventId, seats),
    onSuccess: () => refreshEventLists(queryClient),
  });
}
