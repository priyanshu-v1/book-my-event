import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { app } from './helpers/app.js';
import { useTestDatabase } from './helpers/database.js';
import { anyString, failureOf } from './helpers/response.js';

useTestDatabase();

/**
 * The harness smoke test: it proves the pieces every later suite depends on are wired together —
 * Vitest discovers the file, `createApp()` is driven over HTTP by Supertest without opening a port,
 * the test database is reachable and empty before the test runs, and an unknown route comes back as
 * the failure envelope rather than Express's default HTML page.
 */
describe('api', () => {
  it('answers an unknown route with the 404 failure envelope', async () => {
    const response = await request(app).get('/api/not-a-route');

    expect(response.status).toBe(404);
    expect(failureOf(response)).toEqual({
      success: false,
      error: { code: 'NOT_FOUND', message: anyString },
    });
  });
});