import { prisma } from '../../database/prisma.js';
import { AppError, ErrorCode } from '../../errors/app-error.js';
import type { Prisma } from '../../generated/prisma/client.js';

/**
 * Data access for the bookings feature (`specs/00` keeps data access in repositories).
 *
 * Reading a user's own bookings, and writing a booking together with the seats it takes, is all this
 * feature asks of the database; the write is one operation here because `specs/05` rule 5 stores the
 * booking and decreases `seatsAvailable` in one transaction. Every decision about those rows belongs
 * to the service.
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
 * The seats are taken by a guarded statement rather than by reading a counter and writing it back:
 * the decrement only applies while the row still holds enough seats, so two requests arriving
 * together cannot both pass a check and sell the same seat (`specs/05`, business rule 4). A guard
 * that matched nothing is the `INSUFFICIENT_SEATS` the spec names, and the booking is written only
 * once the seats are its own — both in one transaction, so a failure leaves neither behind.
 *
 * The guard names the seats and deliberately not the event's status: the service has already
 * refused a cancelled event, so a count of zero here can only mean the seats were gone.
 *
 * @throws {AppError} INSUFFICIENT_SEATS when the event no longer has that many seats left.
 */
export function insertBooking(booking: NewBooking): Promise<BookingWithEvent> {
  return prisma.$transaction(async (tx) => {
    const taken = await tx.event.updateMany({
      where: { id: booking.eventId, seatsAvailable: { gte: booking.tickets } },
      data: { seatsAvailable: { decrement: booking.tickets } },
    });

    if (taken.count === 0) {
      throw new AppError(ErrorCode.INSUFFICIENT_SEATS);
    }

    return tx.booking.create({ data: booking, include: { event: true } });
  });
}
