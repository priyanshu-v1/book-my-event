import type { Booking, BookingEvent } from '../../types/booking';
import type { Event } from '../../types/event';
import { TEST_EVENT } from './events';

/** A day, so a fixture's booked instant sits plainly in the past. */
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The booking the suites read (`specs/05-bookings.md`, "Booking" and `specs/06`, "My Bookings").
 *
 * One booking, stated once, however many suites need one: a suite that wants a booking of its own
 * — or this one in another state — builds it from here with the field it is about overridden. What
 * it books is the harness's own event, so the summary a booking carries and the event a card shows
 * are one event rather than two written twice, and the instant it was booked at is read from the
 * clock when the fixture is built, the way an event's start date is, so a suite reading it never
 * begins failing on a date instead of on a change to the app.
 *
 * The record is the contract `specs/05` names and nothing more: a booking never carries
 * `cancelledAt`, and a cancelled one says so through its `status`.
 */
export function bookingFixture(overrides: Partial<Booking> = {}): Booking {
  return {
    id: '9a4c2e60-3f8b-4d17-9c25-6b1e0a7d4f83',
    tickets: 2,
    totalPrice: 2501,
    bookedAt: new Date(Date.now() - DAY_MS).toISOString(),
    status: 'CONFIRMED',
    userId: '3f2a1c88-6b0e-4c1e-9d5b-6a7c8d9e0f11',
    event: bookingEventOf(TEST_EVENT),
    ...overrides,
  };
}

/**
 * The summary a booking carries for an event.
 *
 * The six fields `specs/05` names and no more, so a booking and a card showing the same event state
 * one event rather than two spellings of it, and the seat counters stay on the event contract
 * alone.
 */
export function bookingEventOf(event: Event): BookingEvent {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    startsAt: event.startsAt,
    category: event.category,
  };
}
