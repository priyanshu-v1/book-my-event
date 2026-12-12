import { Router } from 'express';

import { authenticate } from '../auth/middleware.js';
import { book, cancel, listMine } from './controller.js';

/**
 * The booking routes (`specs/05-bookings.md`).
 *
 * The router is mounted at `/api` and each route declares the whole path the spec gives it,
 * because a booking is reached through the event it books (`/events/:id/book`) as well as under
 * the caller's own prefix (`/bookings/me`, `/bookings/:id/cancel`). All three are open to any
 * signed-in user, admins included, so `authenticate` is the whole guard on each; who may cancel a
 * particular booking is the service's rule, not a role.
 */
export const bookingsRouter = Router();

bookingsRouter.post('/events/:id/book', authenticate, book);
bookingsRouter.get('/bookings/me', authenticate, listMine);
bookingsRouter.post('/bookings/:id/cancel', authenticate, cancel);
