import { z } from 'zod';

/**
 * The request body the booking endpoint accepts (`specs/05-bookings.md`, Booking rule 3).
 *
 * The object is strict, like the event bodies, because `specs/00` rule 6 rejects an unexpected
 * field rather than dropping it: a client that sends `userId` or `totalPrice` is told which field
 * to remove instead of having it ignored. `tickets` is measured only as a shape — a whole number
 * of at least one — because the upper end is the seats the event has left, which is a question
 * about the event rather than about the field and is answered with a 409 (`specs/05`, business
 * rule 4).
 *
 * `validate` turns anything this refuses into the 400 `specs/00` describes.
 */

export const bookTicketsSchema = z.strictObject({
  tickets: z.int().min(1),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
