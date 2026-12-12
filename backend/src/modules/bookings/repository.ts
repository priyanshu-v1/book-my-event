import { prisma } from '../../database/prisma.js';
import { AppError, ErrorCode } from '../../errors/app-error.js';
import type { Event, Prisma } from '../../generated/prisma/client.js';
import { raiseSeats, returnSeats, takeSeats } from './seats.js';

/**
 * Data access for the bookings feature (`specs/00` keeps data access in repositories).
 *
 * Looking a booking up by id, listing the ones a user owns, writing a booking together with the
 * seats it takes, giving those seats back on a cancellation, and raising an event's capacity is all
 * this feature asks of the database; each write is one transaction because `specs/05` moves a
 * booking and the event's seats together, and the seat side of every write is the shared statement
 * in `./seats.js` rather than a copy of it. Every decision about those rows belongs to the service.
 */

/** The columns a booking writes; the id, the status and the timestamps are the database's own. */
export interface NewBooking {
  readonly userId: string;
  readonly eventId: string;
  readonly tickets: number;
  readonly totalPrice: string;
}

/** A booking with the event it belongs to, which is what a response summarises (`specs/05`). */
export type BookingWithEvent = Prisma.BookingGetPayload<{ include: { event: true } }>;

/**
 * The booking stored under `id`, with the event it belongs to, or null.
 *
 * The event comes along because a cancellation decides on the event's start date and answers with
 * its summary, so one read serves both — the same reason the list reads its events in one query.
 */
export function findBookingById(id: string): Promise<BookingWithEvent | null> {
  return prisma.booking.findUnique({ where: { id }, include: { event: true } });
}

/**
 * The bookings `userId` owns, most recently booked first (`specs/05`, My bookings).
 *
 * Each one carries its event, because a booking is recognised by the event it is for. Whose bookings
 * may be listed is the id the service took from the verified token, so no caller can be handed
 * somebody else's; `bookedAt` descending is the one order this read answers in.
 */
export function findBookingsByUser(userId: string): Promise<BookingWithEvent[]> {
  return prisma.booking.findMany({
    where: { userId },
    orderBy: { bookedAt: 'desc' },
    include: { event: true },
  });
}

/**
 * Writes `booking` and takes its seats, or refuses when the event can no longer seat it.
 *
 * The seats move through the shared seat-accounting statement (`./seats.js`), which is what keeps
 * two requests arriving together from selling the same seat (`specs/05`, business rule 4); a guard
 * that matched nothing is the `INSUFFICIENT_SEATS` it raises. The booking is written only once the
 * seats are its own — both in one transaction, so a failure leaves neither behind.
 *
 * @throws {AppError} INSUFFICIENT_SEATS when the event no longer has that many seats left.
 */
export function insertBooking(booking: NewBooking): Promise<BookingWithEvent> {
  return prisma.$transaction(async (tx) => {
    await takeSeats(tx, booking.eventId, booking.tickets);

    return tx.booking.create({ data: booking, include: { event: true } });
  });
}

/**
 * Marks `booking` cancelled at `cancelledAt` and returns its tickets to the event it belongs to.
 *
 * The status moves through a guarded statement rather than a read and a write: only a row that is
 * still `CONFIRMED` is cancelled, so two cancellations of the same booking arriving together cannot
 * both return its seats (`specs/05`, business rule 6). A guard that matched nothing is the
 * `BOOKING_ALREADY_CANCELLED` the spec names. The tickets go back through the shared accounting
 * statement (`./seats.js`) in the same transaction as the status (`specs/05`, Cancellation rule 3),
 * so a failure leaves neither behind.
 *
 * The guard names the booking's own status and deliberately not the event's: the service has
 * already refused a booking whose event has started, so a count of zero here can only mean the
 * booking was cancelled. The event is not guarded at all, because returning seats is not a question
 * of how many are left — and the event must exist for the booking to (a foreign key says so).
 *
 * @throws {AppError} BOOKING_ALREADY_CANCELLED when the booking is no longer `CONFIRMED`.
 */
export function cancelBookingAndReturnSeats(
  booking: Pick<BookingWithEvent, 'id' | 'eventId' | 'tickets'>,
  cancelledAt: Date,
): Promise<BookingWithEvent> {
  return prisma.$transaction(async (tx) => {
    const cancelled = await tx.booking.updateMany({
      where: { id: booking.id, status: 'CONFIRMED' },
      data: { status: 'CANCELLED', cancelledAt },
    });

    if (cancelled.count === 0) {
      throw new AppError(ErrorCode.BOOKING_ALREADY_CANCELLED);
    }

    await returnSeats(tx, booking.eventId, booking.tickets);

    return tx.booking.findUniqueOrThrow({ where: { id: booking.id }, include: { event: true } });
  });
}

/**
 * Raises the event `id`'s capacity and its seats available by `seats`, or refuses when it is no
 * longer on sale (`specs/05`, Adding seats).
 *
 * The counters move together through the shared seat-accounting statement (`./seats.js`) — the
 * seats a booking took are reopened without the capacity ever disagreeing with them
 * (`specs/01-data-model.md`, Seat accounting model) — whose status guard is what refuses a top-up
 * on an event a cancellation reached first. The row is read back in the same transaction, so the
 * answer carries what was written rather than what was read before it.
 *
 * @throws {AppError} EVENT_CANCELLED when the event is no longer `ACTIVE`.
 */
export function raiseEventSeats(id: string, seats: number): Promise<Event> {
  return prisma.$transaction(async (tx) => {
    await raiseSeats(tx, id, seats);

    return tx.event.findUniqueOrThrow({ where: { id } });
  });
}
