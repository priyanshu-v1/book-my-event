import type { Request, Response } from 'express';

import { sendSuccess } from '../../http/envelope.js';
import { validate } from '../../http/validate.js';
import { callerOf } from '../auth/middleware.js';
import { idParamSchema } from '../events/schema.js';
import { addSeatsSchema, bookTicketsSchema } from './schema.js';
import { addSeatsToEvent, bookTickets, cancelBooking, listMyBookings } from './service.js';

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
  const { id } = validate(idParamSchema, request.params);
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

/**
 * `POST /api/bookings/:id/cancel` — cancels the caller's own booking and answers 200 with it.
 *
 * The caller is the only thing read from the request besides the id, and it comes from the token
 * the guard verified: the service asks whether the booking belongs to that caller, so naming the id
 * of somebody else's booking cannot cancel it.
 */
export async function cancel(request: Request, response: Response): Promise<void> {
  const { id } = validate(idParamSchema, request.params);
  const caller = callerOf(request);

  sendSuccess(response, 'booking', await cancelBooking(id, caller.id));
}

/**
 * `POST /api/events/:id/add-seats` — raises the event's capacity and its seats available.
 *
 * An admin action, so the route carries `requireAdmin` and the handler reads nothing from the caller.
 * The id and the count are validated like any other input (`specs/00` rule 1), and the answer is the
 * event contract the event endpoints answer with, because what a top-up changes is the event.
 */
export async function addSeats(request: Request, response: Response): Promise<void> {
  const { id } = validate(idParamSchema, request.params);
  const event = await addSeatsToEvent(id, validate(addSeatsSchema, request.body));

  sendSuccess(response, 'event', event);
}
