import { AppError, ErrorCode } from '../../errors/app-error.js';
import type { Event } from '../../generated/prisma/client.js';
import {
  findEventByCode,
  findEventById,
  findUpcomingEvents,
  insertEvent,
  markEventCancelled,
  saveEvent,
  type EditableEvent,
} from './repository.js';
import type { CreateEventInput, UpdateEventInput } from './schema.js';

/**
 * The rules of event management (`specs/03-events.md`).
 *
 * The stored row never leaves this module: what a response carries is assembled here, so no endpoint
 * can hand out a column the contract does not name, and money leaves as a two-decimal JSON number
 * (`specs/01-data-model.md`) rather than as the decimal the column stores.
 */

/** The event a response carries — the contract fields of `specs/03`, and nothing else. */
export interface PublicEvent {
  readonly id: string;
  readonly eventCode: string;
  readonly name: string;
  readonly venue: string;
  readonly category: string;
  readonly startsAt: string;
  readonly ticketPrice: number;
  readonly totalSeats: number;
  readonly seatsAvailable: number;
  readonly status: string;
  readonly cancelledAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** The fields of `event` a client may read; `specs/00` returns a timestamp as an ISO-8601 string. */
export function toPublicEvent(event: Event): PublicEvent {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt.toISOString(),
    ticketPrice: Number(event.ticketPrice.toFixed(2)),
    totalSeats: event.totalSeats,
    seatsAvailable: event.seatsAvailable,
    status: event.status,
    cancelledAt: event.cancelledAt?.toISOString() ?? null,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

/**
 * Publishes an event (`specs/03`, Create).
 *
 * The event starts `ACTIVE` with every seat available — one never starts partially sold — and the
 * code reaches here already normalised by the schema, so a duplicate is found whatever casing or
 * padding the caller used, cancelled events included.
 *
 * @throws {AppError} EVENT_CODE_TAKEN when another event already holds the code.
 */
export async function createEvent(input: CreateEventInput): Promise<PublicEvent> {
  await assertEventCodeFree(input.eventCode);

  const event = await insertEvent({
    ...editableFieldsOf(input),
    totalSeats: input.totalSeats,
    seatsAvailable: input.totalSeats,
  });

  return toPublicEvent(event);
}

/**
 * The upcoming active events, soonest first (`specs/03`, List).
 *
 * One `now` is read for the whole request, so an event cannot slip out of the list part-way through
 * building the answer.
 */
export async function listUpcomingEvents(): Promise<readonly PublicEvent[]> {
  return (await findUpcomingEvents(new Date())).map(toPublicEvent);
}

/**
 * Replaces the editable fields of an event (`specs/03`, Update).
 *
 * Capacity is deliberately not editable here — seats change only through
 * `POST /api/events/:id/add-seats` — so the seats already sold and the capacity itself survive the
 * request untouched, and a booking keeps the price it was sold at.
 *
 * @throws {AppError} NOT_FOUND when no event holds the id, EVENT_CANCELLED when it is cancelled,
 * EVENT_CODE_TAKEN when a different event already holds the code.
 */
export async function updateEvent(id: string, input: UpdateEventInput): Promise<PublicEvent> {
  await assertEventActive(id);
  await assertEventCodeFree(input.eventCode, id);

  return toPublicEvent(await saveEvent(id, editableFieldsOf(input)));
}

/**
 * Cancels an event (`specs/03`, Cancel — logical delete).
 *
 * The row stays, the code stays reserved and the seats are left exactly as they were: the event is
 * simply no longer on sale, which is what keeps the booking history referencing it honest. The
 * cascade over confirmed bookings is `specs/05`'s subject.
 *
 * @throws {AppError} NOT_FOUND when no event holds the id, EVENT_CANCELLED when it is already
 * cancelled.
 */
export async function cancelEvent(id: string): Promise<PublicEvent> {
  await assertEventActive(id);

  return toPublicEvent(await markEventCancelled(id, new Date()));
}

/** The editable columns as they are stored; money is written exactly as the column's two decimals. */
function editableFieldsOf(input: UpdateEventInput): EditableEvent {
  return {
    eventCode: input.eventCode,
    name: input.name,
    venue: input.venue,
    category: input.category,
    startsAt: input.startsAt,
    ticketPrice: input.ticketPrice.toFixed(2),
  };
}

/**
 * Refuses a code another event already holds (`specs/03` rule 1).
 *
 * The rule spans every event ever created, cancelled ones included, and an event being edited is
 * allowed to keep the code it already has — which is why the event under edit is the one exception.
 *
 * @throws {AppError} EVENT_CODE_TAKEN when a different event holds the code.
 */
async function assertEventCodeFree(eventCode: string, exceptId?: string): Promise<void> {
  const holder = await findEventByCode(eventCode);

  if (holder && holder.id !== exceptId) {
    throw new AppError(ErrorCode.EVENT_CODE_TAKEN);
  }
}

/**
 * Refuses an event that is not there, or is no longer on sale (`specs/03`, Update and Cancel).
 *
 * Both endpoints open with the same question — the event must exist and must still be `ACTIVE` — and
 * the order matters: an id naming no row is a 404 even when the caller also sent a taken code, and a
 * cancelled event is refused before the code it keeps is looked at.
 *
 * @throws {AppError} NOT_FOUND when no event holds the id, EVENT_CANCELLED when it is cancelled.
 */
async function assertEventActive(id: string): Promise<void> {
  const event = await findEventById(id);

  if (!event) {
    throw new AppError(ErrorCode.NOT_FOUND);
  }

  if (event.status === 'CANCELLED') {
    throw new AppError(ErrorCode.EVENT_CANCELLED);
  }
}
