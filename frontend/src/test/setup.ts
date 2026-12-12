import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';

import { server } from './mocks/server';

/**
 * Setup for every file in the SPA suite.
 *
 * The jest-dom matchers are registered once here, then the mock server is started for the whole run
 * and stopped when it ends. Each test starts from the handlers in `src/test/mocks` alone, and a
 * request nothing describes fails the test instead of quietly reaching the network.
 *
 * `cleanup()` is called by hand because this suite keeps Vitest globals off, and React Testing
 * Library's automatic cleanup only hooks itself up when a global `afterEach` exists.
 */
beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
});

afterAll(() => {
  server.close();
});
