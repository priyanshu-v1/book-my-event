import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest';

import { TEST_API_BASE_URL } from './mocks/handlers';
import { server } from './mocks/server';

/**
 * Setup for every file in the SPA suite.
 *
 * The jest-dom matchers are registered once here, then the mock server is started for the whole run
 * and stopped when it ends. Each test starts from the handlers in `src/test/mocks` alone, and a
 * request nothing describes fails the test instead of quietly reaching the network.
 *
 * The address the app talks to is fixed here as well, so the suite never depends on a developer's
 * `frontend/.env`; a case that wants a different one stubs it for its own duration and the harness
 * puts it back. The browser's storage is emptied after every test, because the session lives in it:
 * a test that signs nobody in has to start from nobody signed in.
 *
 * `cleanup()` is called by hand because this suite keeps Vitest globals off, and React Testing
 * Library's automatic cleanup only hooks itself up when a global `afterEach` exists.
 */
beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});

beforeEach(() => {
  vi.stubEnv('VITE_API_BASE_URL', TEST_API_BASE_URL);
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  localStorage.clear();
  vi.unstubAllEnvs();
});

afterAll(() => {
  server.close();
});
