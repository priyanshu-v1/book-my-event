import { Router } from 'express';

import { authenticate } from '../auth/middleware.js';
import { book, listMine } from './controller.js';

/**
 * The booking routes (`specs/05-bookings.md`).
 *
 * The router is mounted at `/api` and each route declares the whole path the spec gives it, because a
 * booking is reached through the event it books (`/events/:id/book`) as well as under the caller's own
 * prefix (`/bookings/me`). Both are open to any signed-in user, admins included, so `authenticate` is
 * the whole guard on each.
 */
export const bookingsRouter = Router();

bookingsRouter.post('/events/:id/book', authenticate, book);
bookingsRouter.get('/bookings/me', authenticate, listMine);
