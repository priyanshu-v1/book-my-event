import { z } from 'zod';

/**
 * The request bodies and path parameters the event endpoints accept (`specs/03-events.md`).
 *
 * Both body schemas are strict, because `specs/00` rule 6 rejects an unexpected field rather than
 * dropping it: a client that sends `totalSeats` to `PUT`, or `status` to either endpoint, is told
 * which field to remove instead of having it ignored. `PUT` reads the same field schemas as `POST`
 * minus capacity, so the two endpoints cannot drift apart.
 *
 * `validate` turns anything these refuse into the 400 `specs/00` describes.
 */

/**
 * The bounds the columns themselves fix (`specs/01-data-model.md`): money is `DECIMAL(10,2)` and
 * capacity is an `int4`, so a value outside these ranges could not be stored and is bad input rather
 * than a business limit.
 */
const MAX_TICKET_PRICE = 99_999_999.99;
const MAX_TOTAL_SEATS = 2_147_483_647;

/** An amount of at most two decimals, as a JSON number spells it; the form also keeps `1e-7` out. */
const TWO_DECIMAL_AMOUNT = /^\d+(?:\.\d{1,2})?$/;

/** The four categories the assessment defines; the enum is closed (`specs/01-data-model.md`). */
const CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;

/** The code is normalised before it is measured, so padding cannot make a short code look long. */
const eventCodeSchema = z.string().trim().toUpperCase().pipe(z.string().min(3).max(30));

/**
 * A price is a JSON number greater than zero. `specs/00` refuses a field that does not fit rather
 * than coercing it, which is why a string amount is rejected instead of parsed.
 */
const ticketPriceSchema = z
  .number()
  .gt(0)
  .lte(MAX_TICKET_PRICE)
  .refine((value) => TWO_DECIMAL_AMOUNT.test(String(value)), {
    error: 'An amount may have at most two decimals',
  });

/**
 * A start date names an instant: a full ISO-8601 date-time with `Z` or an offset, stored as the UTC
 * instant it names. A date-only string names no instant at all, so it is refused.
 */
const startsAtSchema = z.iso.datetime({ offset: true }).transform((value) => new Date(value));

/** The fields an admin publishes and edits; `PUT` replaces every one of them. */
const editableEventFields = {
  eventCode: eventCodeSchema,
  name: z.string().trim().min(1).max(120),
  venue: z.string().trim().min(1).max(160),
  category: z.enum(CATEGORIES),
  startsAt: startsAtSchema,
  ticketPrice: ticketPriceSchema,
};

/** `POST /api/events` — everything an event needs, capacity included. */
export const createEventSchema = z.strictObject({
  ...editableEventFields,
  totalSeats: z.int().min(1).max(MAX_TOTAL_SEATS),
});

/** `PUT /api/events/:id` — the same fields minus capacity, which changes through add-seats only. */
export const updateEventSchema = z.strictObject(editableEventFields);

/** The path parameter both single-event endpoints take; an id that is not a UUID is bad input. */
export const eventIdSchema = z.object({ id: z.uuid() });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
