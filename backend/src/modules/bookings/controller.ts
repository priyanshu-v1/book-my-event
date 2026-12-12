import type { Request, Response } from 'express';

import { sendSuccess } from '../../http/envelope.js';
import { validate } from '../../http/validate.js';
import { callerOf } from '../auth/middleware.js';
import { eventIdSchema } from '../events/schema.js';
import { bookTicketsSchema } from './schema.js';
import { bookTickets, listMyBookings } from './service.js';

/**
 * The booking endpoints (`specs/05-bookings.md`).
 *
 * A controller validates the request, calls one service function and answers in the shared
 * envelope; no rule lives here. The id is validated like any other input (`specs/00` rule 1), which
 * is what makes a malformed one a 400 rather than a missing event, and the caller comes from the
 * token the guard verified rather than from the body. A handler may be async and let its promise
 * reject — Express 5 forwards that to the error handler on its own.
 */

/** `POST /api/events/:id/book` — books the tickets and answers 201 with the booking. */
export async function book(request: Request, response: Response): Promise<void> {
  const { id } = validate(eventIdSchema, request.params);
  const caller = callerOf(request);
  const booking = await bookTickets(id, caller.id, validate(bookTicketsSchema, request.body));

  sendSuccess(response, 'booking', booking, 201);
}

/**
 * `GET /api/bookings/me` — the caller's own bookings, most recently booked first.
 *
 * Nothing is read from the request but the caller, and the caller comes from the token the guard
 * verified, which is what makes the list the caller's own rather than whatever an id in the path or
 * the query asked for. `specs/05` gives this endpoint no other parameter.
 */
export async function listMine(request: Request, response: Response): Promise<void> {
  const caller = callerOf(request);

  sendSuccess(response, 'bookings', await listMyBookings(caller.id));
}
