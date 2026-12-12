import { setupServer } from 'msw/node';

/**
 * The mock server the suite starts (see `src/test/setup.ts`).
 *
 * It carries no handlers yet — Phase 6 adds the API handlers here as the contract they describe
 * becomes real. A test can always add its own for the duration of a single test with
 * `server.use(...)`, which is how the scaffold proves the interception works.
 */
export const server = setupServer();
