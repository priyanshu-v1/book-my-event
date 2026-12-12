import { useQuery } from '@tanstack/react-query';

import { listMyBookings } from '../api/bookings';

/**
 * The caller's own bookings, as My Bookings reads them (`specs/06-frontend-app.md`, "Query keys").
 *
 * One key holds them — the caller's own list, in the API's own order, which is most recently booked
 * first and is never re-sorted here. The two booking writes aim at this same key so a cancelled
 * booking is re-read from the API rather than patched on screen, and the entry states the status the
 * API answered with.
 */
export function useMyBookings() {
  return useQuery({ queryKey: ['bookings'], queryFn: listMyBookings });
}
