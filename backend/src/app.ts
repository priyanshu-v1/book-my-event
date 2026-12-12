import express, { type Express } from 'express';

import { errorHandler, notFoundHandler } from './http/error-handler.js';
import { authRouter } from './modules/auth/routes.js';
import { eventsRouter } from './modules/events/routes.js';

/**
 * Builds the Express application.
 *
 * The app is returned without listening, so tests can drive it through Supertest without opening a
 * port (`src/server.ts` is the only place that listens). Feature routers are mounted between the
 * JSON body parser and the two handlers that finish the request: a route nothing matched becomes
 * the failure envelope, and every error raised from then on becomes a response in one place.
 */
export function createApp(): Express {
  const app = express();

  app.use(express.json());

  app.use('/api/auth', authRouter);
  app.use('/api/events', eventsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
