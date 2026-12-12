import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { app } from './helpers/app.js';
import { useTestDatabase } from './helpers/database.js';

useTestDatabase();

/**
 * The harness smoke test: it proves the pieces every later suite depends on are wired together —
 * Vitest discovers the file, `createApp()` is driven over HTTP by Supertest without opening a port,
 * and the test database is reachable and empty before the test runs. The response body belongs to
 * the envelope task, so only the status is asserted here.
 */
describe('api', () => {
  it('answers an unknown route with 404', async () => {
    const response = await request(app).get('/api/not-a-route');

    expect(response.status).toBe(404);
  });
});