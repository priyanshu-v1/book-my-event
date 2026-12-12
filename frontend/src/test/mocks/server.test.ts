import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';

import { server } from './server';

// The probe is the harness's own proof: the mock server started by the test setup intercepts a
// request a suite describes, so the API handlers in `./handlers` can be trusted to describe the API.
// It uses an address of its own, because what it tests is the interception, not the app's endpoint.
const PROBE_URL = 'http://localhost:4000/api/health';

describe('mock server', () => {
  it('intercepts a request the handler describes', async () => {
    const envelope = { success: true, data: { status: 'ok' } };

    server.use(http.get(PROBE_URL, () => HttpResponse.json(envelope)));

    const response = await fetch(PROBE_URL);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(envelope);
  });
});
