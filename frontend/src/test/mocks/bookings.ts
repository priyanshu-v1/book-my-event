import { HttpResponse } from 'msw';

import type { ApiSuccess } from '../../types/api';
import type { Booking } from '../../types/booking';
import { TEST_API_BASE_URL } from './handlers';

/**
 * The booking endpoints the suites exercise (`specs/05-bookings.md`), as the addresses the resource
 * module calls and the answers the API gives.
 *
 * The base URL and the envelope live in `handlers.ts`; what the three booking endpoints are called,
 * and what each answers with, live here, because more than one suite reads them — the modal writes a
 * booking, the dashboard watches the seats a booking moves, and My Bookings reads, cancels and
 * refreshes. A suite still states its own recorder for the request it is about: whether the request
 * was made, what it carried and how often are that case's own questions, so it builds its handler
 * from these addresses rather than being handed one.
 */

/** The caller's own bookings (`specs/05`, "My bookings"). */
export function myBookingsUrl(): string {
  return `${TEST_API_BASE_URL}/bookings/me`;
}

/** The address a booking is written to, for the event it books. */
export function bookUrl(eventId: string): string {
  return `${TEST_API_BASE_URL}/events/${eventId}/book`;
}

/** The address one booking is cancelled through. */
export function cancelUrl(bookingId: string): string {
  return `${TEST_API_BASE_URL}/bookings/${bookingId}/cancel`;
}

/** One booking written or cancelled, as the endpoint answers: `data.booking`. */
export function bookingAnswer(booking: Booking, status: number) {
  return HttpResponse.json(
    { success: true, data: { booking } } satisfies ApiSuccess<{ booking: Booking }>,
    { status },
  );
}

/** The caller's bookings, as `GET /api/bookings/me` answers them: `data.bookings`. */
export function bookingsAnswer(bookings: Booking[]) {
  return HttpResponse.json({
    success: true,
    data: { bookings },
  } satisfies ApiSuccess<{ bookings: Booking[] }>);
}
