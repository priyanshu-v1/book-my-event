import type { Booking } from '../types/booking';
import { request } from './client';

/**
 * The booking endpoints (`specs/05-bookings.md`), as the calls the rest of the app makes.
 *
 * All three answer with the booking they acted on — a booking is created, cancelled or listed — so a
 * screen reads the same contract wherever it meets one, and the caller's own bookings are the read
 * that answers about nobody but the owner of the token that asked.
 */
export async function listMyBookings(): Promise<Booking[]> {
  const { bookings } = await request<{ bookings: Booking[] }>('/bookings/me');

  return bookings;
}

/** Books `tickets` of one event for the caller, answering the booking the API created. */
export async function bookTickets(eventId: string, tickets: number): Promise<Booking> {
  const { booking } = await request<{ booking: Booking }>(`/events/${eventId}/book`, {
    method: 'POST',
    body: { tickets },
  });

  return booking;
}

/** Cancels one of the caller's own bookings, answering it as the API left it. */
export async function cancelBooking(bookingId: string): Promise<Booking> {
  const { booking } = await request<{ booking: Booking }>(`/bookings/${bookingId}/cancel`, {
    method: 'POST',
  });

  return booking;
}
