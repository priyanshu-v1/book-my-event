import { setupServer } from 'msw/node';

import { handlers } from './handlers';

/**
 * The mock server the suite starts (see `src/test/setup.ts`).
 *
 * It carries the endpoints the suites exercise, described once in `./handlers` on the contract types
 * the app reads, so a handler cannot drift from the specs. A case overrides one for the duration of a
 * single test with `server.use(...)`, which is how the suites state a refusal the shared handlers
 * answer successfully.
 */
export const server = setupServer(...handlers);
