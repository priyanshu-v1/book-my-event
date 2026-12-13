import { useMutation, useQueryClient } from '@tanstack/react-query';

import { bookTickets } from '../api/bookings';
import { refreshEventListsAndBookings } from './queryKeys';

/** One booking request: the event it books, and the number of tickets to take. */
interface BookingRequest {
  eventId: string;
  tickets: number;
}

/**
 * Booking tickets (`specs/06-frontend-app.md`, "Invalidation" and "Cache rules").
 *
 * The write is the API's, and what is on screen afterwards is its answer: a success refreshes the
 * event lists — so the seats every card shows are the ones that are actually left, and never a count
 * this client adjusted itself — and the caller's own bookings, which the new booking belongs to.
 * Which two lists those are, and why they move together, is stated once in `queryKeys.ts`.
 *
 * A refused booking refreshes nothing, because a write that was refused changed nothing it did not
 * cause ("Business rules" 8); the modal shows the API's message and the visitor tries again.
 * The refresh is called from `onSuccess` and from nowhere else, so a refusal touches no list.
 */
export function useBookTickets() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventId, tickets }: BookingRequest) => bookTickets(eventId, tickets),
    onSuccess: () => refreshEventListsAndBookings(queryClient),
  });
}
