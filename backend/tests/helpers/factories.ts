import { prisma } from '../../src/database/prisma.js';

/**
 * Fixtures for the suites that need rows to exist before they can assert anything.
 *
 * Each factory writes a valid row and takes the fields a test needs to vary, so a suite states the one
 * thing it is about instead of repeating a whole record. The defaults are deliberately unremarkable —
 * a future event, capacity equal to the seats available — because a rule that is not under test
 * should never be the reason a test fails.
 */

/** Comfortably in the future: an event built on this start is upcoming and can still be booked. */
const EVENT_START = new Date('2027-03-14T18:30:00.000Z');

/**
 * A user that satisfies every column the schema requires; a normal user unless a case is about an
 * admin, whose role the token carries and the guard reads.
 */
export function createUser(email = 'booker@example.test', role: 'USER' | 'ADMIN' = 'USER') {
  return prisma.user.create({
    data: { name: 'Priya Raman', email, passwordHash: 'not-a-real-hash', role },
  });
}

interface EventFields {
  readonly eventCode?: string;
  readonly name?: string;
  readonly venue?: string;
  readonly category?: 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';
  readonly status?: 'ACTIVE' | 'CANCELLED';
  readonly startsAt?: Date;
  readonly ticketPrice?: string;
  readonly totalSeats?: number;
  readonly seatsAvailable?: number;
}

/** When a fixture event was withdrawn; a cancelled event still holds its code (`specs/03`). */
const CANCELLED_AT = new Date('2026-12-01T00:00:00.000Z');

/**
 * An event that satisfies every column the schema requires; capacity fills the seats by default, it
 * starts on the default future date and it is active unless a case asks for something else. The
 * name, venue and category can be varied because the suites that filter on them state a case in
 * those terms.
 */
export function createEvent({
  eventCode = 'SUMMER-BEATS-2027',
  name = 'Summer Beats',
  venue = 'Sunshine Arena',
  category = 'CONCERT',
  status = 'ACTIVE',
  startsAt = EVENT_START,
  ticketPrice = '1250.50',
  totalSeats = 10,
  seatsAvailable = totalSeats,
}: EventFields = {}) {
  return prisma.event.create({
    data: {
      eventCode,
      name,
      venue,
      category,
      startsAt,
      ticketPrice,
      totalSeats,
      seatsAvailable,
      status,
      cancelledAt: status === 'CANCELLED' ? CANCELLED_AT : null,
    },
  });
}

/** A confirmed booking for a user and an event, priced at the default event's ticket price. */
export function createBooking(userId: string, eventId: string, tickets = 2) {
  return prisma.booking.create({
    data: { userId, eventId, tickets, totalPrice: '2501.00' },
  });
}
