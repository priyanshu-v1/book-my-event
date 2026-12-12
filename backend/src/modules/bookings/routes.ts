import { Router } from 'express';

import { authenticate } from '../auth/middleware.js';
import { book } from './controller.js';

/**
 * The booking routes (`specs/05-bookings.md`).
 *
 * The router is mounted at `/api` and each route declares the whole path the spec gives it, because
 * a booking is reached through the event it books (`/events/:id/book`) rather than under a prefix
 * of its own. Booking is open to any signed-in user, admins included, so `authenticate` is the
 * whole guard.
 */
export const bookingsRouter = Router();

bookingsRouter.post('/events/:id/book', authenticate, book);
