import { AppError, ErrorCode } from '../../errors/app-error.js';
import type { Event } from '../../generated/prisma/client.js';
import { findEventById } from '../events/repository.js';
import {
  cancelBookingAndReturnSeats,
  findBookingById,
  findBookingsByUser,
  insertBooking,
  type BookingWithEvent,
} from './repository.js';
import type { BookTicketsInput } from './schema.js';

/**
 * The rules of booking tickets, reading them back and cancelling them (`specs/05-bookings.md`).
 *
 * The stored row never leaves this module: what a response carries is assembled here, so no
 * endpoint can hand out a column the contract does not name, and money leaves as a two-decimal
 * JSON number (`specs/01-data-model.md`) rather than as the decimal the column stores. The event a
 * ticket is booked against is read through the events feature's repository, so "the event stored
 * under an id" has one definition; the list reads its events with the bookings, in that one query,
 * because what each row carries is a summary of the event it belongs to rather than the event.
 */

/** The event summary a booking carries (`specs/05-bookings.md`). */
export interface BookingEventSummary {
  readonly id: string;
  readonly eventCode: string;
  readonly name: string;
  readonly venue: string;
  readonly startsAt: string;
  readonly category: string;
}

/**
 * The booking shape `data.booking` carries (`specs/05-bookings.md`).
 *
 * Deliberately not the whole entity: a booking answer is what its owner needs to recognise it — the
 * ticket count, the price it was sold at, when it was made, its status — plus the event summary
 * above. `cancelledAt` is not part of it, since a cancelled booking says so through `status`.
 */
export interface PublicBooking {
  readonly id: string;
  readonly tickets: number;
  readonly totalPrice: number;
  readonly bookedAt: string;
  readonly status: string;
  readonly userId: string;
  readonly event: BookingEventSummary;
}

/**
 * The fields of a booking a client may read.
 *
 * Money leaves as the two-decimal JSON number `specs/01-data-model.md` fixes, and every timestamp
 * as an ISO-8601 string (`specs/00`), so no client ever sees the decimal the column stores.
 */
export function toPublicBooking(booking: BookingWithEvent): PublicBooking {
  const { event } = booking;

  return {
    id: booking.id,
    tickets: booking.tickets,
    totalPrice: Number(booking.totalPrice.toFixed(2)),
    bookedAt: booking.bookedAt.toISOString(),
    status: booking.status,
    userId: booking.userId,
    event: {
      id: event.id,
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      startsAt: event.startsAt.toISOString(),
      category: event.category,
    },
  };
}

/**
 * Books `input.tickets` seats of the event `eventId` for `userId` (`specs/05`, Booking).
 *
 * The event is asked whether it may be booked at all before anything is written, so the rule reads
 * as a rule and a refusal leaves every row exactly as it was. What that check cannot cover — two
 * requests passing it at the same instant — is the guarded decrement `insertBooking` runs, which
 * answers the loser of that race with the same 409.
 *
 * The price is the event's own at this moment (`specs/05` rule 4) multiplied by the tickets in
 * decimal arithmetic, and it is what the booking keeps (`specs/05`, business rule 3).
 *
 * @throws {AppError} NOT_FOUND when no event holds the id, EVENT_CANCELLED when it is cancelled,
 * EVENT_ALREADY_STARTED when it has started, INSUFFICIENT_SEATS when fewer tickets remain.
 */
export async function bookTickets(
  eventId: string,
  userId: string,
  input: BookTicketsInput,
): Promise<PublicBooking> {
  const event = await assertEventBookable(eventId);

  assertSeatsAvailable(event, input.tickets);

  return toPublicBooking(
    await insertBooking({
      userId,
      eventId,
      tickets: input.tickets,
      totalPrice: event.ticketPrice.mul(input.tickets).toFixed(2),
    }),
  );
}

/**
 * The bookings `userId` owns, most recently booked first (`specs/05`, My bookings).
 *
 * The caller's own id is the whole filter, and it comes from the token the guard verified, so the
 * answer can never hold a booking somebody else made. A cancelled booking is listed like any other,
 * with its status, because `specs/05` keeps it so history is never hidden. Every row is serialised by
 * `toPublicBooking`, so this list and the booking a single response carries are one contract.
 */
export async function listMyBookings(userId: string): Promise<readonly PublicBooking[]> {
  return (await findBookingsByUser(userId)).map(toPublicBooking);
}

/**
 * Cancels the booking `bookingId` for the caller `userId` (`specs/05`, Cancellation).
 *
 * The booking is asked whether it may be cancelled at all before anything is written, so the rule
 * reads as a rule and a refusal leaves every row exactly as it was. What that check cannot
 * cover — two cancellations of the same booking arriving together — is the guarded write
 * `cancelBookingAndReturnSeats` runs, which refuses the loser with the same 409 rather than
 * returning its seats twice.
 *
 * One `now` is read for the whole request: the same instant decides whether the event has started
 * and is stamped as `cancelledAt`.
 *
 * @throws {AppError} NOT_FOUND when no booking holds the id, FORBIDDEN when the caller did not make
 * it, BOOKING_ALREADY_CANCELLED when it is already cancelled, EVENT_ALREADY_STARTED when its event
 * has begun.
 */
export async function cancelBooking(bookingId: string, userId: string): Promise<PublicBooking> {
  const now = new Date();
  const booking = await assertBookingCancellable(bookingId, userId, now);

  return toPublicBooking(await cancelBookingAndReturnSeats(booking, now));
}

/**
 * Refuses an event that is not there, is no longer on sale, or has already begun (`specs/05`,
 * Booking rule 2).
 *
 * The order is existence, then the status, then the clock, and `now` is read once for the whole
 * request because every date comparison is server-side (`specs/00` rule 3). `specs/05` fixes no
 * precedence between a cancelled event and a started one, so the status is asked first — the order
 * the event write endpoints already state.
 *
 * @throws {AppError} NOT_FOUND when no event holds the id, EVENT_CANCELLED when it is cancelled,
 * EVENT_ALREADY_STARTED when it starts at or before now.
 */
async function assertEventBookable(id: string): Promise<Event> {
  const now = new Date();
  const event = await findEventById(id);

  if (!event) {
    throw new AppError(ErrorCode.NOT_FOUND);
  }

  if (event.status === 'CANCELLED') {
    throw new AppError(ErrorCode.EVENT_CANCELLED);
  }

  if (hasStarted(event.startsAt, now)) {
    throw new AppError(ErrorCode.EVENT_ALREADY_STARTED);
  }

  return event;
}

/**
 * Refuses tickets the event cannot seat (`specs/05`, Booking rule 3 and business rule 4).
 *
 * The count is well formed by the time it arrives — the schema measured it — so this is the event's
 * answer rather than the field's, which is why it is a 409 and not a 400.
 *
 * @throws {AppError} INSUFFICIENT_SEATS when fewer than `tickets` seats are left.
 */
function assertSeatsAvailable(event: Event, tickets: number): void {
  if (tickets > event.seatsAvailable) {
    throw new AppError(ErrorCode.INSUFFICIENT_SEATS);
  }
}

/**
 * Refuses a booking that is not there, is not the caller's, is already cancelled, or names an event
 * that has begun (`specs/05`, Cancellation rules 1 and 2).
 *
 * The order is existence, then ownership, then the two states: an id naming no row has no owner to
 * ask about, and a caller who does not own the booking is refused before a booking that is not
 * theirs is inspected. `specs/05` fixes no precedence between the two states, so the booking's own
 * status is asked first — the order the booking endpoint already states for the event's. `now` is
 * passed in rather than read here, so one request has one clock and the instant that decides
 * whether the event has started is also the one stamped as `cancelledAt`.
 *
 * @throws {AppError} NOT_FOUND when no booking holds the id, FORBIDDEN when another user made it,
 * BOOKING_ALREADY_CANCELLED when it is already cancelled, EVENT_ALREADY_STARTED when its event has
 * begun.
 */
async function assertBookingCancellable(
  id: string,
  userId: string,
  now: Date,
): Promise<BookingWithEvent> {
  const booking = await findBookingById(id);

  if (!booking) {
    throw new AppError(ErrorCode.NOT_FOUND);
  }

  if (booking.userId !== userId) {
    throw new AppError(ErrorCode.FORBIDDEN);
  }

  if (booking.status === 'CANCELLED') {
    throw new AppError(ErrorCode.BOOKING_ALREADY_CANCELLED);
  }

  if (hasStarted(booking.event.startsAt, now)) {
    throw new AppError(ErrorCode.EVENT_ALREADY_STARTED);
  }

  return booking;
}

/**
 * Whether an event starting at `startsAt` has begun by `now` (`specs/05`, business rule 5).
 *
 * One comparison serves both halves of that rule — an event that has started cannot be booked,
 * and a booking for an event that has started cannot be cancelled — so the boundary cannot move
 * in one endpoint and be left behind in the other. It is `<=` rather than `<`: at the instant it
 * starts, an event has begun.
 */
function hasStarted(startsAt: Date, now: Date): boolean {
  return startsAt.getTime() <= now.getTime();
}
