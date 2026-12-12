import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';

import { server } from './server';

// The probe stands in for the API handlers Phase 6 adds: it proves that the mock server started by
// the test setup intercepts a request, so a later suite can trust it to describe the API. The URL is
// written out here because nothing reads VITE_API_BASE_URL yet.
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
