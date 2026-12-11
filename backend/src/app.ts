import express, { type Express } from 'express';

/**
 * Builds the Express application.
 *
 * The app is returned without listening, so tests can drive it through
 * Supertest without opening a port (`src/server.ts` is the only place that
 * listens). Feature routers, the response envelope and the central error
 * handlers are layered on here as those pieces land.
 */
export function createApp(): Express {
  const app = express();

  app.use(express.json());

  return app;
}
