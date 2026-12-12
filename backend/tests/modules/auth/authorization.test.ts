import express, { type Express } from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { getEnv } from '../../../src/config/env.js';
import { sendSuccess } from '../../../src/http/envelope.js';
import { errorHandler } from '../../../src/http/error-handler.js';
import { authenticate, requireAdmin } from '../../../src/modules/auth/middleware.js';
import { signToken } from '../../../src/modules/auth/token.js';
import { dataOf, failureOf } from '../../helpers/response.js';

/**
 * The token guard and the admin guard (`specs/02-authentication.md`).
 *
 * `createApp()` mounts its two finishing handlers after every router, so a protected route cannot be
 * added to it yet: the events and bookings routers that will carry these guards arrive in later
 * phases. This probe wires them the way those routers will, in the same order. Nothing here touches
 * the database — a token identifies its caller without a lookup — so no fixtures are needed either.
 */

/** A well-formed identifier for a caller that need not exist, since the guard reads no row. */
const CALLER_ID = '0195f7c2-1d3a-7a4b-8f2e-9c0d1e2f3a4b';

/** Another secret, long enough to sign with, that the API has never seen. */
const OTHER_SECRET = 'a-signing-secret-the-api-has-never-seen';

function createProbeApp(): Express {
  const probe = express();

  probe.get('/probe/protected', authenticate, (guardedRequest, response) => {
    sendSuccess(response, 'caller', guardedRequest.user);
  });

  probe.get('/probe/admin', authenticate, requireAdmin, (_request, response) => {
    sendSuccess(response, 'allowed', true);
  });

  probe.use(errorHandler);

  return probe;
}

const probeApp = createProbeApp();

/** A token the API's own secret signs, for the caller the guard is expected to identify. */
function tokenFor(role: 'USER' | 'ADMIN'): string {
  return signToken({ id: CALLER_ID, role });
}

/** The claims a case signs for itself, which is how a payload the API never issues is built. */
interface TokenClaims {
  readonly sub?: string;
  readonly role: string;
}

/** A token the API's own secret signs, expiring in an hour, for the claims a case chooses. */
function signedWithOurSecret(claims: TokenClaims): string {
  return jwt.sign(claims, getEnv().jwtSecret, { expiresIn: 3600 });
}

/**
 * A token the API's own secret signed with an expiry in the past.
 *
 * The expiry is a claim rather than an option: jsonwebtoken refuses `expiresIn` on a payload that
 * already carries `exp`, and no test can wait for a real token to age.
 */
function expiredToken(): string {
  return jwt.sign(
    { sub: CALLER_ID, role: 'USER', exp: Math.floor(Date.now() / 1000) - 60 },
    getEnv().jwtSecret,
  );
}

/** Calls a probe route with the given Authorization header, if a case sends one at all. */
function call(route: string, authorization?: string) {
  const probe = request(probeApp).get(route);

  return authorization === undefined ? probe : probe.set('Authorization', authorization);
}

describe('authenticate', () => {
  it('lets a valid token through and identifies the caller', async () => {
    const response = await call('/probe/protected', `Bearer ${tokenFor('USER')}`);

    expect(response.status).toBe(200);
    expect(dataOf<{ caller: { id: string; role: string } }>(response).caller).toEqual({
      id: CALLER_ID,
      role: 'USER',
    });
  });

  it('accepts the bearer scheme whatever its case', async () => {
    const response = await call('/probe/protected', `bearer ${tokenFor('USER')}`);

    expect(response.status).toBe(200);
  });

  it('refuses a request with no Authorization header', async () => {
    const response = await call('/probe/protected');

    expect(response.status).toBe(401);
    expect(failureOf(response).error.code).toBe('UNAUTHENTICATED');
    expect(response.body).not.toHaveProperty('data');
  });

  it('refuses a header that does not carry a bearer token', async () => {
    const withoutScheme = await call('/probe/protected', tokenFor('USER'));
    const anotherScheme = await call('/probe/protected', 'Basic abc123');

    expect(withoutScheme.status).toBe(401);
    expect(anotherScheme.status).toBe(401);
  });

  it('refuses a token it cannot verify', async () => {
    const response = await call('/probe/protected', 'Bearer not.a.token');

    expect(response.status).toBe(401);
    expect(failureOf(response).error.code).toBe('UNAUTHENTICATED');
  });

  it('refuses a token signed with another secret', async () => {
    const foreign = jwt.sign({ sub: CALLER_ID, role: 'USER' }, OTHER_SECRET, { expiresIn: 3600 });

    const response = await call('/probe/protected', `Bearer ${foreign}`);

    expect(response.status).toBe(401);
    expect(failureOf(response).error.code).toBe('UNAUTHENTICATED');
  });

  it('refuses an expired token', async () => {
    const response = await call('/probe/protected', `Bearer ${expiredToken()}`);

    expect(response.status).toBe(401);
    expect(failureOf(response).error.code).toBe('UNAUTHENTICATED');
  });

  it('refuses a token whose payload carries no usable identity', async () => {
    const withoutSubject = await call(
      '/probe/protected',
      `Bearer ${signedWithOurSecret({ role: 'USER' })}`,
    );
    const unknownRole = await call(
      '/probe/protected',
      `Bearer ${signedWithOurSecret({ sub: CALLER_ID, role: 'SUPERUSER' })}`,
    );

    expect(withoutSubject.status).toBe(401);
    expect(unknownRole.status).toBe(401);
  });
});

describe('requireAdmin', () => {
  it('lets an admin token through', async () => {
    const response = await call('/probe/admin', `Bearer ${tokenFor('ADMIN')}`);

    expect(response.status).toBe(200);
  });

  it('refuses a valid non-admin token with 403', async () => {
    const response = await call('/probe/admin', `Bearer ${tokenFor('USER')}`);

    expect(response.status).toBe(403);
    expect(failureOf(response).error.code).toBe('FORBIDDEN');
  });

  it('refuses an admin-only route without a token as unauthenticated', async () => {
    const response = await call('/probe/admin');

    expect(response.status).toBe(401);
    expect(failureOf(response).error.code).toBe('UNAUTHENTICATED');
  });
});
