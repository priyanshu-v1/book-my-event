import type { Request, Response } from 'express';

import { sendSuccess } from '../../http/envelope.js';
import { validate } from '../../http/validate.js';
import {
  createEventSchema,
  eventIdSchema,
  searchEventsSchema,
  updateEventSchema,
} from './schema.js';
import {
  cancelEvent,
  createEvent,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
} from './service.js';

/**
 * The five event endpoints (`specs/03-events.md`, `specs/04-event-search.md`).
 *
 * A controller validates the request, calls one service function and answers in the shared envelope;
 * no rule lives here. A handler may be async and let its promise reject — Express 5 forwards that to
 * the error handler on its own, so nothing needs a wrapper. The id is validated like any other input
 * (`specs/00` rule 1), which is what makes a malformed one a 400 rather than a missing event.
 */

/** `POST /api/events` — publishes an event and answers 201 with it. */
export async function create(request: Request, response: Response): Promise<void> {
  const event = await createEvent(validate(createEventSchema, request.body));

  sendSuccess(response, 'event', event, 201);
}

/** `GET /api/events` — the upcoming active events, soonest first. */
export async function list(_request: Request, response: Response): Promise<void> {
  sendSuccess(response, 'events', await listUpcomingEvents());
}

/** `GET /api/events/search` — the active events matching the query, soonest first. */
export async function search(request: Request, response: Response): Promise<void> {
  const query = validate(searchEventsSchema, request.query);

  sendSuccess(response, 'events', await searchEvents(query));
}

/** `PUT /api/events/:id` — replaces the editable fields and answers 200 with the event. */
export async function update(request: Request, response: Response): Promise<void> {
  const { id } = validate(eventIdSchema, request.params);
  const event = await updateEvent(id, validate(updateEventSchema, request.body));

  sendSuccess(response, 'event', event);
}

/** `DELETE /api/events/:id` — cancels the event and answers 200 with it. */
export async function cancel(request: Request, response: Response): Promise<void> {
  const { id } = validate(eventIdSchema, request.params);

  sendSuccess(response, 'event', await cancelEvent(id));
}
