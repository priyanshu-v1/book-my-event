import { z } from 'zod';

/**
 * The request bodies, query parameters and path parameters the event endpoints accept
 * (`specs/03-events.md`, `specs/04-event-search.md`).
 *
 * Both body schemas are strict, because `specs/00` rule 6 rejects an unexpected field rather than
 * dropping it: a client that sends `totalSeats` to `PUT`, or `status` to either endpoint, is told
 * which field to remove instead of having it ignored. `PUT` reads the same field schemas as `POST`
 * minus capacity, so the two endpoints cannot drift apart, and the search query is strict for the
 * same reason — an unknown parameter is refused rather than ignored (`specs/04` rule 3).
 *
 * `validate` turns anything these refuse into the 400 `specs/00` describes.
 */

/**
 * The bounds the columns themselves fix (`specs/01-data-model.md`): money is `DECIMAL(10,2)` and
 * capacity is an `int4`, so a value outside these ranges could not be stored and is bad input rather
 * than a business limit. Capacity is exported because a seat top-up measures the count it is given
 * against the same range (`specs/05`, Adding seats).
 */
const MAX_TICKET_PRICE = 99_999_999.99;
export const MAX_TOTAL_SEATS = 2_147_483_647;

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
 * A start date, and either date bound of a search, names an instant: a full ISO-8601 date-time with
 * `Z` or an offset, read as the UTC instant it names. A date-only string names no instant at all, so
 * it is refused.
 */
const instantSchema = z.iso.datetime({ offset: true }).transform((value) => new Date(value));

/** The fields an admin publishes and edits; `PUT` replaces every one of them. */
const editableEventFields = {
  eventCode: eventCodeSchema,
  name: z.string().trim().min(1).max(120),
  venue: z.string().trim().min(1).max(160),
  category: z.enum(CATEGORIES),
  startsAt: instantSchema,
  ticketPrice: ticketPriceSchema,
};

/** `POST /api/events` — everything an event needs, capacity included. */
export const createEventSchema = z.strictObject({
  ...editableEventFields,
  totalSeats: z.int().min(1).max(MAX_TOTAL_SEATS),
});

/** `PUT /api/events/:id` — the same fields minus capacity, which changes through add-seats only. */
export const updateEventSchema = z.strictObject(editableEventFields);

/**
 * A price bound (`specs/04`) as a query string spells it: an amount of at most two decimals and no
 * sign, read by the same pattern the body's price is measured against. Zero is accepted, because
 * `specs/04` states `minPrice=0` as no lower bound and `maxPrice=0` as an empty list.
 */
const priceBoundSchema = z.string().regex(TWO_DECIMAL_AMOUNT, {
  error: 'A price must be an amount of at most two decimals',
});

/**
 * `GET /api/events/search` — every filter optional (`specs/04-event-search.md`).
 *
 * A query string is text, so each parameter needs a reader that turns it into the value the spec
 * means: a fragment is trimmed and may not be empty, a category is one of the four exact values, a
 * date bound is the instant rule the event bodies use, and a price bound is an amount. A parameter
 * sent twice arrives as an array, which none of these readers accept — `specs/00` rule 6 refuses a
 * field that does not fit rather than coercing it.
 *
 * A reversed range is refused against its closing bound alone (`dateTo`, `maxPrice`), so a client is
 * pointed at the value that has to change rather than at both ends of the range.
 */
export const searchEventsSchema = z
  .strictObject({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z.enum(CATEGORIES).optional(),
    dateFrom: instantSchema.optional(),
    dateTo: instantSchema.optional(),
    minPrice: priceBoundSchema.optional(),
    maxPrice: priceBoundSchema.optional(),
  })
  .superRefine((query, ctx) => {
    if (isDateRangeReversed(query.dateFrom, query.dateTo)) {
      ctx.addIssue({
        code: 'custom',
        path: ['dateTo'],
        message: 'dateTo must not be earlier than dateFrom',
      });
    }

    if (isPriceRangeReversed(query.minPrice, query.maxPrice)) {
      ctx.addIssue({
        code: 'custom',
        path: ['maxPrice'],
        message: 'maxPrice must not be below minPrice',
      });
    }
  });

/**
 * Whether the closing date bound sits before the opening one (`specs/04` rule 3); a range is only
 * reversed when both bounds are there.
 */
function isDateRangeReversed(lower: Date | undefined, upper: Date | undefined): boolean {
  return lower !== undefined && upper !== undefined && upper.getTime() < lower.getTime();
}

/**
 * The same question for the two price bounds, compared as exact counts of hundredths — never as
 * JavaScript numbers — so `1000` is seen above `900` and no float round trip decides the answer.
 */
function isPriceRangeReversed(lower: string | undefined, upper: string | undefined): boolean {
  return lower !== undefined && upper !== undefined && hundredthsOf(upper) < hundredthsOf(lower);
}

/** An amount as a whole number of hundredths; only ever handed what `priceBoundSchema` accepted. */
function hundredthsOf(amount: string): bigint {
  const [whole, fraction = ''] = amount.split('.');

  return BigInt(whole + fraction.padEnd(2, '0'));
}

/**
 * The path parameter of an endpoint that names one row — the event an event endpoint acts on, and
 * the booking a cancellation names (`specs/05`). Both ids are the UUID `specs/01-data-model.md`
 * fixes, so one reader serves them; an id that is not one is bad input (`specs/00` rule 1) rather
 * than a missing resource.
 */
export const idParamSchema = z.object({ id: z.uuid() });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
