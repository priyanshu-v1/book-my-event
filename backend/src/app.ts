import cors from 'cors';
import express, { type Express } from 'express';

import { getEnv } from './config/env.js';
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
 * The SPA is served from an origin of its own, so the CORS middleware comes first: it answers the
 * permission check a browser makes before it sends a request carrying a token or a JSON body, and
 * it answers for the origins the environment names (`CORS_ORIGINS`) and no others. A preflight is
 * finished there, so nothing further down the stack has to know one was made.
 *
 * Each router sits at the prefix its endpoints share. The bookings router is the exception and is
 * mounted at `/api`, because its endpoints are reached through the event they act on
 * (`/events/:id/book`) as well as under the caller's own prefix (`/bookings/me`); a path no event
 * route matched falls through to it, which is what lets the two routers share `/api/events`.
 */
export function createApp(): Express {
  const app = express();

  // One call covers the whole list: `cors` matches the request's origin against each entry.
  app.use(cors({ origin: [...getEnv().corsOrigins] }));

  app.use(express.json());

  app.use('/api/auth', authRouter);
  app.use('/api/events', eventsRouter);
  app.use('/api', bookingsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
