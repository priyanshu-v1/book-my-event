import { Router } from 'express';

import { authenticate, requireAdmin } from '../auth/middleware.js';
import { cancel, create, list, search, update } from './controller.js';

/**
 * The event routes, mounted at `/api/events` (`specs/03-events.md`, `specs/04-event-search.md`).
 *
 * Reading — the list and the search alike — needs an identity only; publishing, editing and
 * cancelling are admin actions, so they carry `requireAdmin` after `authenticate` — which is also
 * what tells a token-less request apart from a normal user's, 401 against 403.
 */
export const eventsRouter = Router();

eventsRouter.post('/', authenticate, requireAdmin, create);
eventsRouter.get('/', authenticate, list);
eventsRouter.get('/search', authenticate, search);
eventsRouter.put('/:id', authenticate, requireAdmin, update);
eventsRouter.delete('/:id', authenticate, requireAdmin, cancel);
