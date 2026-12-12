import { describe, expect, it } from 'vitest';

import { prisma } from '../../src/database/prisma.js';
import { useTestDatabase } from '../helpers/database.js';
import { rejectionFrom } from '../helpers/database-error.js';

useTestDatabase();

/**
 * The rules `specs/01-data-model.md` places in the database instead of in a service.
 *
 * Every test drives the client with input a service would have refused, so what rejects the row is
 * the constraint itself — the guarantee that a bug in a service cannot corrupt data. Assertions name
 * the rule: our own CHECK constraints by the name the migration gives them, and the constraints
 * Prisma generates by the kind of violation PostgreSQL reports, so renaming one of those cannot fail
 * a test for the wrong reason.
 */

const STARTS_AT = new Date('2027-03-14T18:30:00.000Z');

/** A well-formed identifier that no row holds. */
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';

const DUPLICATE_KEY = 'duplicate key value violates unique constraint';
const FOREIGN_KEY = 'violates foreign key constraint';

/** A user that satisfies every column the schema requires. */
function createUser(email = 'booker@example.test') {
  return prisma.user.create({
    data: { name: 'Priya Raman', email, passwordHash: 'not-a-real-hash' },
  });
}

interface EventFields {
  readonly eventCode?: string;
  readonly ticketPrice?: string;
  readonly totalSeats?: number;
  readonly seatsAvailable?: number;
}

/** An event that satisfies every column the schema requires; capacity fills the seats by default. */
function createEvent({
  eventCode = 'SUMMER-BEATS-2027',
  ticketPrice = '1250.50',
  totalSeats = 10,
  seatsAvailable = totalSeats,
}: EventFields = {}) {
  return prisma.event.create({
    data: {
      eventCode,
      name: 'Summer Beats',
      venue: 'Sunshine Arena',
      category: 'CONCERT',
      startsAt: STARTS_AT,
      ticketPrice,
      totalSeats,
      seatsAvailable,
    },
  });
}

function createBooking(userId: string, eventId: string, tickets = 2) {
  return prisma.booking.create({
    data: { userId, eventId, tickets, totalPrice: '2501.00' },
  });
}

describe('database invariants', () => {
  describe('uniqueness', () => {
    it('refuses a second user with the same email', async () => {
      await createUser('taken@example.test');

      expect(await rejectionFrom(() => createUser('taken@example.test'))).toContain(DUPLICATE_KEY);
    });

    it('refuses a second event with the same event code', async () => {
      await createEvent({ eventCode: 'SUNSET-JAZZ' });

      expect(await rejectionFrom(() => createEvent({ eventCode: 'SUNSET-JAZZ' }))).toContain(
        DUPLICATE_KEY,
      );
    });
  });

  describe('seat accounting', () => {
    it('refuses an event whose capacity is below one seat', async () => {
      expect(await rejectionFrom(() => createEvent({ totalSeats: 0, seatsAvailable: 0 }))).toContain(
        'events_total_seats_at_least_one',
      );
    });

    it('refuses an event with negative seats available', async () => {
      expect(await rejectionFrom(() => createEvent({ seatsAvailable: -1 }))).toContain(
        'events_seats_available_non_negative',
      );
    });

    it('refuses an event with more seats available than capacity', async () => {
      expect(
        await rejectionFrom(() => createEvent({ totalSeats: 5, seatsAvailable: 6 })),
      ).toContain('events_seats_available_within_capacity');
    });
  });

  describe('tickets and money', () => {
    it('refuses an event whose price is not positive', async () => {
      expect(await rejectionFrom(() => createEvent({ ticketPrice: '0.00' }))).toContain(
        'events_ticket_price_positive',
      );
      expect(await rejectionFrom(() => createEvent({ ticketPrice: '-5.00' }))).toContain(
        'events_ticket_price_positive',
      );
    });

    it('refuses a booking for fewer than one ticket', async () => {
      const user = await createUser();
      const event = await createEvent();

      expect(await rejectionFrom(() => createBooking(user.id, event.id, 0))).toContain(
        'bookings_tickets_at_least_one',
      );
      expect(await rejectionFrom(() => createBooking(user.id, event.id, -1))).toContain(
        'bookings_tickets_at_least_one',
      );
    });

    it('stores a price as a two-decimal amount', async () => {
      const exact = await createEvent({ ticketPrice: '1250.50' });
      const rounded = await createEvent({ eventCode: 'ROUNDED-PRICE', ticketPrice: '19.999' });

      expect(exact.ticketPrice.toFixed(2)).toBe('1250.50');
      expect(rounded.ticketPrice.toFixed(2)).toBe('20.00');
    });
  });

  describe('bookings reference real rows', () => {
    it('refuses a booking for an unknown user', async () => {
      const event = await createEvent();

      expect(await rejectionFrom(() => createBooking(UNKNOWN_ID, event.id))).toContain(FOREIGN_KEY);
    });

    it('refuses a booking for an unknown event', async () => {
      const user = await createUser();

      expect(await rejectionFrom(() => createBooking(user.id, UNKNOWN_ID))).toContain(FOREIGN_KEY);
    });

    it('refuses to delete a user who holds a booking', async () => {
      const user = await createUser();
      const event = await createEvent();
      await createBooking(user.id, event.id);

      expect(
        await rejectionFrom(() => prisma.user.delete({ where: { id: user.id } })),
      ).toContain(FOREIGN_KEY);
    });

    it('refuses to delete an event that has bookings', async () => {
      const user = await createUser();
      const event = await createEvent();
      await createBooking(user.id, event.id);

      expect(
        await rejectionFrom(() => prisma.event.delete({ where: { id: event.id } })),
      ).toContain(FOREIGN_KEY);
    });
  });

  describe('column defaults', () => {
    it('stores a new user as USER, an event as ACTIVE and a booking as CONFIRMED', async () => {
      const user = await createUser();
      const event = await createEvent();
      const booking = await createBooking(user.id, event.id);

      expect(user.role).toBe('USER');
      expect(event.status).toBe('ACTIVE');
      expect(event.createdAt).toBeInstanceOf(Date);
      expect(event.cancelledAt).toBeNull();
      expect(booking.status).toBe('CONFIRMED');
      expect(booking.bookedAt).toBeInstanceOf(Date);
      expect(booking.cancelledAt).toBeNull();
    });
  });
});

