import { Router } from 'express';

import { authenticate, requireAdmin } from '../auth/middleware.js';
import { addSeats, book, cancel, listMine } from './controller.js';

/**
 * The booking routes (`specs/05-bookings.md`).
 *
 * The router is mounted at `/api` and each route declares the whole path the spec gives it, because
 * a booking is reached through the event it books (`/events/:id/book`) as well as under the caller's
 * own prefix (`/bookings/me`, `/bookings/:id/cancel`). Booking, listing and cancelling are open to
 * any signed-in user, admins included, so `authenticate` is the whole guard on those, and who may
 * cancel a particular booking is the service's rule rather than a role. Adding seats is the admin's
 * alone, so its route carries `requireAdmin` after `authenticate` — which is what tells a token-less
 * request apart from a normal user's, 401 against 403.
 */
export const bookingsRouter = Router();

bookingsRouter.post('/events/:id/book', authenticate, book);
bookingsRouter.get('/bookings/me', authenticate, listMine);
bookingsRouter.post('/bookings/:id/cancel', authenticate, cancel);
bookingsRouter.post('/events/:id/add-seats', authenticate, requireAdmin, addSeats);
