import type { EventCategory } from './event';

/**
 * The booking contract `specs/05-bookings.md` defines, as the SPA reads it.
 *
 * A booking carries its own record — the tickets, the total it was sold for, when it was booked and
 * whether it is still confirmed — beside an event *summary* rather than the whole event: the six
 * fields a visitor needs in order to recognise what they booked. The seat counters are deliberately
 * absent, because they belong to the event contract and would be stale the moment somebody else
 * booked; the seats are read from the event lists a write refreshes instead.
 *
 * `BOOKING_STATUSES` is the single definition of the two states a booking can be in, so the type a
 * comparison is made against is the casing the API issues, and a cancelled booking stays readable as
 * history (`specs/05`, "My bookings" 2).
 */
export const BOOKING_STATUSES = ['CONFIRMED', 'CANCELLED'] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

/** The event a booking is for, as `data.booking.event` reports it (`specs/05`). */
export interface BookingEvent {
  readonly id: string;
  readonly eventCode: string;
  readonly name: string;
  readonly venue: string;
  readonly startsAt: string;
  readonly category: EventCategory;
}

/** One booking, as `data.booking` and every entry of `data.bookings` report it (`specs/05`). */
export interface Booking {
  readonly id: string;
  readonly tickets: number;
  readonly totalPrice: number;
  readonly bookedAt: string;
  readonly status: BookingStatus;
  readonly userId: string;
  readonly event: BookingEvent;
}
