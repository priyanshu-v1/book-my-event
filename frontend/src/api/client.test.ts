import { HttpResponse, http } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { storeSession } from '../lib/sessionStorage';
import { TEST_API_BASE_URL, TEST_SESSION } from '../test/mocks/handlers';
import { server } from '../test/mocks/server';
import { ApiError, onUnauthenticated, request } from './client';

/**
 * The one module that makes an HTTP request (`specs/06`, "Data layer").
 *
 * It builds the address from the configured base URL, carries the session's token, unwraps the
 * envelope and turns a failure into one typed error, so nothing else in the app knows a URL, reads a
 * status code or parses a response. A request the API never answered is reported in the same shape,
 * which is what lets a screen offer a retry without knowing whether the server was reached.
 */
const CREDENTIALS = { email: 'ada@bookmyevent.test', password: 'not-the-password' };

/** The listeners the cases below register, so a case that fails cannot leave one behind. */
const registered: Array<() => void> = [];

function watch(listener: () => void): void {
  registered.push(onUnauthenticated(listener));
}

afterEach(() => {
  registered.splice(0).forEach((off) => off());
});

describe('request', () => {
  it('addresses the endpoint the base URL and the path name', async () => {
    const seen = vi.fn();
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.other.test/api');
    server.use(
      http.get('http://api.other.test/api/events', ({ request: seenRequest }) => {
        seen(seenRequest.url);
        return HttpResponse.json({ success: true, data: { events: [] } });
      }),
    );

    await request('/events');

    expect(seen).toHaveBeenCalledWith('http://api.other.test/api/events');
  });

  it('addresses the endpoint with one slash, whatever the base URL ends with', async () => {
    const seen = vi.fn();
    vi.stubEnv('VITE_API_BASE_URL', 'http://api.other.test/api/');
    server.use(
      http.get('http://api.other.test/api/events', ({ request: seenRequest }) => {
        seen(seenRequest.url);
        return HttpResponse.json({ success: true, data: { events: [] } });
      }),
    );

    await request('/events');

    expect(seen).toHaveBeenCalledWith('http://api.other.test/api/events');
  });

  it('answers the payload inside data', async () => {
    const events = [{ id: 'e1', name: 'A night of jazz' }];
    server.use(
      http.get(`${TEST_API_BASE_URL}/events`, () =>
        HttpResponse.json({ success: true, data: { events } }),
      ),
    );

    await expect(request<{ events: typeof events }>('/events')).resolves.toEqual({ events });
  });

  it('carries the stored session as a bearer token', async () => {
    const seenHeader = vi.fn();
    storeSession(TEST_SESSION);
    server.use(
      http.get(`${TEST_API_BASE_URL}/bookings/me`, ({ request: seenRequest }) => {
        seenHeader(seenRequest.headers.get('Authorization'));
        return HttpResponse.json({ success: true, data: { bookings: [] } });
      }),
    );

    await request('/bookings/me');

    expect(seenHeader).toHaveBeenCalledWith(`Bearer ${TEST_SESSION.token}`);
  });

  it('sends no bearer token when no session is stored', async () => {
    const seenHeader = vi.fn();
    server.use(
      http.get(`${TEST_API_BASE_URL}/events`, ({ request: seenRequest }) => {
        seenHeader(seenRequest.headers.get('Authorization'));
        return HttpResponse.json({ success: true, data: { events: [] } });
      }),
    );

    await request('/events');

    expect(seenHeader).toHaveBeenCalledWith(null);
  });

  it('reports a failure envelope as one error carrying its code, message and details', async () => {
    const details = [{ field: 'email', message: 'Enter a valid email address.' }];
    server.use(
      http.post(`${TEST_API_BASE_URL}/auth/login`, () =>
        HttpResponse.json(
          {
            success: false,
            error: { code: 'VALIDATION_ERROR', message: 'The request is not valid.', details },
          },
          { status: 400 },
        ),
      ),
    );

    const failure = await request('/auth/login', { method: 'POST', body: CREDENTIALS }).catch(
      (cause: unknown) => cause,
    );

    if (!(failure instanceof ApiError)) {
      throw new Error('expected the client to report an ApiError');
    }
    expect(failure.code).toBe('VALIDATION_ERROR');
    expect(failure.message).toBe('The request is not valid.');
    expect(failure.details).toEqual(details);
    expect(failure.status).toBe(400);
  });

  it('reports a request that never reached the API in the same shape', async () => {
    server.use(http.get(`${TEST_API_BASE_URL}/events`, () => HttpResponse.error()));

    const failure = await request('/events').catch((cause: unknown) => cause);

    if (!(failure instanceof ApiError)) {
      throw new Error('expected the client to report an ApiError');
    }
    expect(failure.code).toBe('NETWORK_ERROR');
    expect(failure.status).toBeNull();
    expect(failure.message).not.toBe('');
  });

  it('reports a response that is not the envelope in the same shape', async () => {
    server.use(
      http.get(`${TEST_API_BASE_URL}/events`, () => HttpResponse.json({ hello: 'there' })),
    );

    const failure = await request('/events').catch((cause: unknown) => cause);

    if (!(failure instanceof ApiError)) {
      throw new Error('expected the client to report an ApiError');
    }
    expect(failure.code).toBe('UNEXPECTED_RESPONSE');
    expect(failure.message).not.toBe('');
  });

  it('reports a response it cannot read as an envelope in the same shape', async () => {
    server.use(
      http.get(`${TEST_API_BASE_URL}/events`, () => HttpResponse.text('<html>Not the API</html>')),
    );

    const failure = await request('/events').catch((cause: unknown) => cause);

    if (!(failure instanceof ApiError)) {
      throw new Error('expected the client to report an ApiError');
    }
    expect(failure.code).toBe('UNEXPECTED_RESPONSE');
  });

  it('tells the session when a protected request is refused', async () => {
    const ended = vi.fn();
    storeSession(TEST_SESSION);
    watch(ended);
    server.use(
      http.get(`${TEST_API_BASE_URL}/bookings/me`, () =>
        HttpResponse.json(
          { success: false, error: { code: 'UNAUTHENTICATED', message: 'Your session ended.' } },
          { status: 401 },
        ),
      ),
    );

    const failure = await request('/bookings/me').catch((cause: unknown) => cause);

    if (!(failure instanceof ApiError)) {
      throw new Error('expected the client to report an ApiError');
    }
    expect(failure.code).toBe('UNAUTHENTICATED');
    expect(ended).toHaveBeenCalledTimes(1);
  });

  it('leaves the session alone when a 401 answers a request that sent no token', async () => {
    const ended = vi.fn();
    const seenHeader = vi.fn();
    storeSession(TEST_SESSION);
    watch(ended);
    server.use(
      http.post(`${TEST_API_BASE_URL}/auth/login`, ({ request: seenRequest }) => {
        seenHeader(seenRequest.headers.get('Authorization'));
        return HttpResponse.json(
          {
            success: false,
            error: { code: 'INVALID_CREDENTIALS', message: 'Email and password do not match.' },
          },
          { status: 401 },
        );
      }),
    );

    const failure = await request('/auth/login', {
      method: 'POST',
      body: CREDENTIALS,
      attachToken: false,
    }).catch((cause: unknown) => cause);

    if (!(failure instanceof ApiError)) {
      throw new Error('expected the client to report an ApiError');
    }
    expect(failure.code).toBe('INVALID_CREDENTIALS');
    expect(seenHeader).toHaveBeenCalledWith(null);
    expect(ended).not.toHaveBeenCalled();
  });

  it('leaves the session alone when a request is refused for want of permission', async () => {
    const ended = vi.fn();
    storeSession(TEST_SESSION);
    watch(ended);
    server.use(
      http.get(`${TEST_API_BASE_URL}/bookings/me`, () =>
        HttpResponse.json(
          { success: false, error: { code: 'FORBIDDEN', message: 'That booking is not yours.' } },
          { status: 403 },
        ),
      ),
    );

    const failure = await request('/bookings/me').catch((cause: unknown) => cause);

    if (!(failure instanceof ApiError)) {
      throw new Error('expected the client to report an ApiError');
    }
    expect(failure.code).toBe('FORBIDDEN');
    expect(ended).not.toHaveBeenCalled();
  });
});
