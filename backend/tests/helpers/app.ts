import { createApp } from '../../src/app.js';

/**
 * The API under test.
 *
 * Supertest drives this app in-process, so a test exercises the real middleware stack without
 * opening a port (`src/server.ts` is the only place that listens).
 */
export const app = createApp();