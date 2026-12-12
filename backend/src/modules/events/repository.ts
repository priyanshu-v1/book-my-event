import { prisma } from '../../database/prisma.js';
import { AppError, ErrorCode } from '../../errors/app-error.js';
import { Prisma, type Category } from '../../generated/prisma/client.js';

/**
 * Data access for the events feature (`specs/00` keeps data access in repositories).
 *
 * Looking an event up by id or code, writing one, listing the ones a query describes, and
 * cancelling one with the bookings it had sold is all this feature asks of the database; every
 * decision about those rows belongs to the service.
 */

/** The columns a creation writes; the id, the status and the timestamps are the database's own. */
export interface NewEvent {
  readonly eventCode: string;
  readonly name: string;
  readonly venue: string;
  readonly category: Category;
  readonly startsAt: Date;
  readonly ticketPrice: string;
  readonly totalSeats: number;
  readonly seatsAvailable: number;
}

/** The columns an update replaces (`specs/03`); capacity and the seats already sold stay put. */
export type EditableEvent = Omit<NewEvent, 'totalSeats' | 'seatsAvailable'>;

/** The event stored under `eventCode`, or null. A cancelled event keeps its code, so it counts. */
export function findEventByCode(eventCode: string) {
  return prisma.event.findUnique({ where: { eventCode } });
}

/** The event stored under `id`, or null. */
export function findEventById(id: string) {
  return prisma.event.findUnique({ where: { id } });
}

/**
 * The events matching `where`, soonest first — the one read behind the listing and the search
 * (`specs/03`, List, and `specs/04-event-search.md`).
 *
 * What may be listed is a rule, so the filter is built by the service and handed over ready to run:
 * the listing's "active and starting now or later" is the same object with no filters, and `now`
 * is read by the service, so one request decides what it means exactly once. `startsAt` ascending
 * is the one order both endpoints answer in.
 */
export function findEvents(where: Prisma.EventWhereInput) {
  return prisma.event.findMany({ where, orderBy: { startsAt: 'asc' } });
}

/** Stores a new event, which the caller has already filled with the seats it starts with. */
export async function insertEvent(event: NewEvent) {
  try {
    return await prisma.event.create({ data: event });
  } catch (error) {
    throw asEventCodeTaken(error);
  }
}

/** Replaces the editable columns of the event `id`, leaving capacity and the seats sold alone. */
export async function saveEvent(id: string, fields: EditableEvent) {
  try {
    return await prisma.event.update({ where: { id }, data: fields });
  } catch (error) {
    throw asEventCodeTaken(error);
  }
}

/**
 * Cancels the event `id` at `cancelledAt` and cancels the bookings it had already sold.
 *
 * The event's status moves through a guarded statement rather than a read and a write: only a row
 * still `ACTIVE` is cancelled, so a cancellation arriving between the service's check and this
 * write cannot re-stamp an event that is already withdrawn (`specs/03`, Cancel rule 4). A guard
 * that matched nothing is the `EVENT_CANCELLED` the spec names. The event's confirmed bookings
 * become `CANCELLED` at the same instant, in the same transaction (`specs/05`, Event cancellation
 * cascade), keeping the tickets and the price each was sold at; their own guard is what leaves a
 * booking its owner had already cancelled alone. No seat is returned, because the event is no
 * longer bookable at all (`specs/01-data-model.md`, Seat accounting model) — which is why this
 * write calls no seat-accounting statement: cancelling an event is the one operation that sits
 * outside the shared accounting in `modules/bookings/seats.ts`.
 *
 * @throws {AppError} EVENT_CANCELLED when the event is no longer `ACTIVE`.
 */
export function markEventCancelled(id: string, cancelledAt: Date) {
  return prisma.$transaction(async (tx) => {
    const cancelled = await tx.event.updateMany({
      where: { id, status: 'ACTIVE' },
      data: { status: 'CANCELLED', cancelledAt },
    });

    if (cancelled.count === 0) {
      throw new AppError(ErrorCode.EVENT_CANCELLED);
    }

    await tx.booking.updateMany({
      where: { eventId: id, status: 'CONFIRMED' },
      data: { status: 'CANCELLED', cancelledAt },
    });

    return tx.event.findUniqueOrThrow({ where: { id } });
  });
}

/**
 * The error to report for a write the unique index on `event_code` refused.
 *
 * The service checks whether a code is free before it writes, which is what makes the rule readable;
 * this covers the one case that check cannot — two requests passing it at the same instant — so a
 * lost race is the same 409 the caller would have received a moment earlier, rather than an
 * unexplained 500 for a case `specs/03` states. Any other error is returned untouched and reported
 * as the fault it is.
 */
function asEventCodeTaken(error: unknown): unknown {
  const isDuplicateCode =
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';

  return isDuplicateCode ? new AppError(ErrorCode.EVENT_CODE_TAKEN) : error;
}
