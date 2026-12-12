import { HttpResponse, http } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { storeSession } from '../lib/sessionStorage';
import { TEST_API_BASE_URL, TEST_SESSION, TEST_USER } from '../test/mocks/handlers';
import { server } from '../test/mocks/server';
import { login, register } from './auth';

/**
 * The auth endpoints the SPA calls (`specs/02`, "Endpoints"), as typed calls.
 *
 * A resource module is the only place that names a URL: it states which path a call reaches and which
 * part of the envelope a caller gets back, so no component has to know either. Both of these
 * endpoints are public, so neither carries the session's token — a login the API refuses can then
 * never be read as the session ending (`specs/06`, "Session").
 */
describe('auth api', () => {
  it('logs in through the auth endpoint and answers the session', async () => {
    const credentials = { email: 'ada@bookmyevent.test', password: 'correct-horse' };
    const sent = vi.fn();
    server.use(
      http.post(`${TEST_API_BASE_URL}/auth/login`, async ({ request }) => {
        sent(await request.json());
        return HttpResponse.json({ success: true, data: TEST_SESSION });
      }),
    );

    await expect(login(credentials)).resolves.toEqual(TEST_SESSION);

    expect(sent).toHaveBeenCalledWith(credentials);
  });

  it('registers through the auth endpoint and answers the created user', async () => {
    const account = {
      name: 'Grace Hopper',
      email: 'grace@bookmyevent.test',
      password: 'correct-horse',
    };
    const sent = vi.fn();
    server.use(
      http.post(`${TEST_API_BASE_URL}/auth/register`, async ({ request }) => {
        sent(await request.json());
        return HttpResponse.json({ success: true, data: { user: TEST_USER } }, { status: 201 });
      }),
    );

    await expect(register(account)).resolves.toEqual(TEST_USER);

    expect(sent).toHaveBeenCalledWith(account);
  });

  it('sends no session token to an endpoint that is public', async () => {
    const seenHeader = vi.fn();
    storeSession(TEST_SESSION);
    server.use(
      http.post(`${TEST_API_BASE_URL}/auth/login`, ({ request }) => {
        seenHeader(request.headers.get('Authorization'));
        return HttpResponse.json({ success: true, data: TEST_SESSION });
      }),
    );

    await login({ email: 'ada@bookmyevent.test', password: 'correct-horse' });

    expect(seenHeader).toHaveBeenCalledWith(null);
  });
});
