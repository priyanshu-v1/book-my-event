import { z } from 'zod';

import { MAX_TOTAL_SEATS } from '../events/schema.js';

/**
 * The request bodies the booking endpoints accept (`specs/05-bookings.md`).
 *
 * Both objects are strict, like the event bodies, because `specs/00` rule 6 rejects an unexpected
 * field rather than dropping it: a client that sends `userId` or `totalPrice` is told which field to
 * remove instead of having it ignored. `tickets` is measured only as a shape — a whole number of at
 * least one — because the upper end is the seats the event has left, which is a question about the
 * event rather than about the field and is answered with a 409 (`specs/05`, business rule 4).
 *
 * `validate` turns anything these refuse into the 400 `specs/00` describes.
 */

export const bookTicketsSchema = z.strictObject({
  tickets: z.int().min(1),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;

/**
 * The request body `POST /api/events/:id/add-seats` accepts (`specs/05-bookings.md`, Adding seats).
 *
 * The count is a whole number of at least one, like a booking's tickets, and it is measured against
 * the capacity column's own range, because a top-up the column could not store is bad input rather
 * than a business limit — the range `specs/01-data-model.md` fixes and the events schema already
 * states. Whether the event has room for the capacity the top-up would produce is a question about
 * the event, which the service answers.
 */
export const addSeatsSchema = z.strictObject({
  seats: z.int().min(1).max(MAX_TOTAL_SEATS),
});

export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
