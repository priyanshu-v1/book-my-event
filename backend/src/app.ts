import express, { type Express } from 'express';

import { errorHandler, notFoundHandler } from './http/error-handler.js';
import { authRouter } from './modules/auth/routes.js';
import { bookingsRouter } from './modules/bookings/routes.js';
import { eventsRouter } from './modules/events/routes.js';

/**
 * Builds the Express application.
 *
 * The app is returned without listening, so tests can drive it through Supertest without opening a
 * port (`src/server.ts` is the only place that listens). Feature routers are mounted between the
 * JSON body parser and the two handlers that finish the request: a route nothing matched becomes
 * the failure envelope, and every error raised from then on becomes a response in one place.
 *
 * Each router sits at the prefix its endpoints share. The bookings router is the exception and is
 * mounted at `/api`, because its endpoints are reached through the event they act on
 * (`/events/:id/book`) as well as under the caller's own prefix (`/bookings/me`); a path no event
 * route matched falls through to it, which is what lets the two routers share `/api/events`.
 */
export function createApp(): Express {
  const app = express();

  app.use(express.json());

  app.use('/api/auth', authRouter);
  app.use('/api/events', eventsRouter);
  app.use('/api', bookingsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
