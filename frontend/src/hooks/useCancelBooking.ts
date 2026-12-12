import { useMutation, useQueryClient } from '@tanstack/react-query';

import { cancelBooking } from '../api/bookings';

/**
 * Cancelling one of the caller's own bookings (`specs/06-frontend-app.md`, "Invalidation").
 *
 * A cancellation returns its tickets to the event (`specs/05`, "Cancellation" 3), so it refreshes
 * both the caller's bookings — whose entry now reads as cancelled, from the API's own answer — and
 * the event lists, whose cards show the seats that came back.
 *
 * A refused cancellation refreshes nothing ("Business rules" 8): the confirmation stays open with the
 * API's message, and the caller's waiting lists are left as they were.
 */
export function useCancelBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (bookingId: string) => cancelBooking(bookingId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}
