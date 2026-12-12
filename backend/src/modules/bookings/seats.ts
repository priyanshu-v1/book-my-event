import { AppError, ErrorCode } from '../../errors/app-error.js';
import type { Prisma } from '../../generated/prisma/client.js';

/**
 * Seat accounting — the one place a seat counter moves (`specs/05-bookings.md`, business rule 1).
 *
 * Every statement that changes `totalSeats` or `seatsAvailable` is one of the three functions
 * below, so booking, cancelling, adding seats and cancelling an event cannot drift apart:
 * `takeSeats` books tickets out of the seats available, `returnSeats` gives a cancelled booking's
 * tickets back, and `raiseSeats` raises both counters by the same amount.
 *
 * Two writes deliberately sit outside them. Cancelling an event moves no counter at all
 * (`specs/01-data-model.md`, Seat accounting model), so the cascade calls none of these and the
 * event is simply no longer bookable. Creating an event initialises both counters as it inserts the
 * row, because a new event has sold nothing yet and there is no movement to make.
 *
 * Each statement is guarded rather than reading a counter and writing it back, so two requests
 * arriving together cannot both act on the same seats (`specs/05`, business rules 4 and 6) — a
 * guard that matched nothing is the 409 the spec names. Each function runs on the transaction
 * client its caller opened, which is what keeps a seat move in the same transaction as the row that
 * caused it.
 */

/**
 * Takes `tickets` out of the seats available of the event `eventId` (`specs/05`, Booking rule 5).
 *
 * The decrement only applies while the row still holds enough seats, so a request that finds the
 * seats gone is refused rather than overselling the event (`specs/05`, business rule 4). The guard
 * names the seats and deliberately not the event's status, because the service has already refused
 * a cancelled event by the time this runs.
 *
 * @throws {AppError} INSUFFICIENT_SEATS when the event no longer has that many seats left.
 */
export async function takeSeats(
  tx: Prisma.TransactionClient,
  eventId: string,
  tickets: number,
): Promise<void> {
  const taken = await tx.event.updateMany({
    where: { id: eventId, seatsAvailable: { gte: tickets } },
    data: { seatsAvailable: { decrement: tickets } },
  });

  if (taken.count === 0) {
    throw new AppError(ErrorCode.INSUFFICIENT_SEATS);
  }
}

/**
 * Returns `tickets` to the seats available of the event `eventId` (`specs/05`, Cancellation rule 3).
 *
 * `totalSeats` is deliberately untouched: a cancellation reopens seats, it does not change
 * capacity. No guard is needed, because returning seats is not a question of how many are left.
 * The row must exist for the booking that references it to (a foreign key says so).
 */
export async function returnSeats(
  tx: Prisma.TransactionClient,
  eventId: string,
  tickets: number,
): Promise<void> {
  await tx.event.update({
    where: { id: eventId },
    data: { seatsAvailable: { increment: tickets } },
  });
}

/**
 * Raises the event `id`'s capacity and its seats available by `seats` (`specs/05`, Adding seats).
 *
 * Both counters move by the same amount in one statement, so the seats a booking took are reopened
 * without the capacity ever disagreeing with them (`specs/01-data-model.md`, Seat accounting model).
 * Increments compose, so no seat guard is needed; the guard names the status instead, because a
 * cancellation arriving between the service's check and this write would otherwise add seats to an
 * event nobody can book.
 *
 * @throws {AppError} EVENT_CANCELLED when the event is no longer `ACTIVE`.
 */
export async function raiseSeats(
  tx: Prisma.TransactionClient,
  id: string,
  seats: number,
): Promise<void> {
  const raised = await tx.event.updateMany({
    where: { id, status: 'ACTIVE' },
    data: {
      totalSeats: { increment: seats },
      seatsAvailable: { increment: seats },
    },
  });

  if (raised.count === 0) {
    throw new AppError(ErrorCode.EVENT_CANCELLED);
  }
}
