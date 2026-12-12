import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { getEnv } from '../../../src/config/env.js';
import { prisma } from '../../../src/database/prisma.js';
import { hashPassword } from '../../../src/modules/auth/password.js';
import { app } from '../../helpers/app.js';
import { userOf } from '../../helpers/auth.js';
import { useTestDatabase } from '../../helpers/database.js';
import { dataOf, failureOf } from '../../helpers/response.js';

useTestDatabase();

/**
 * `POST /api/auth/login` (`specs/02-authentication.md`).
 *
 * The account is written straight into the database with a real hash rather than registered through
 * the API, so a case here fails only for a reason of its own. The token is read back with
 * `jsonwebtoken` itself: what the endpoint must produce is a token the API can verify, not one that
 * merely comes out of our own helper.
 */

const EMAIL = 'priya@example.test';
const PASSWORD = 'CorrectHorse1';

/** An account with a hash a login can verify, stored the way a registration would store it. */
async function createAccount(email = EMAIL, password = PASSWORD) {
  return prisma.user.create({
    data: { name: 'Priya Raman', email, passwordHash: await hashPassword(password) },
  });
}

function login(body: Record<string, unknown> = { email: EMAIL, password: PASSWORD }) {
  return request(app).post('/api/auth/login').send(body);
}

describe('POST /api/auth/login', () => {
  it('answers with a token and the user', async () => {
    const account = await createAccount();

    const response = await login();

    expect(response.status).toBe(200);

    const user = userOf(response);

    expect(dataOf<{ token: string }>(response).token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/);
    expect(user.id).toBe(account.id);
    expect(user.name).toBe('Priya Raman');
    expect(user.email).toBe(EMAIL);
    expect(user.role).toBe('USER');
    expect(user.createdAt).toBe(account.createdAt.toISOString());
  });

  it('issues a token that names the account it was issued for', async () => {
    const account = await createAccount();

    const response = await login();
    const { token } = dataOf<{ token: string }>(response);

    expect(jwt.verify(token, getEnv().jwtSecret)).toMatchObject({
      sub: account.id,
      role: 'USER',
    });
  });

  it('never returns the password or its hash', async () => {
    const account = await createAccount();

    const response = await login();

    expect(JSON.stringify(response.body)).not.toContain(PASSWORD);
    expect(JSON.stringify(response.body)).not.toContain(account.passwordHash);
    expect(userOf(response)).not.toHaveProperty('passwordHash');
    expect(userOf(response)).not.toHaveProperty('password');
  });

  it('finds the account whatever the case of the email', async () => {
    await createAccount();

    const response = await login({ email: '  PRIYA@Example.Test  ', password: PASSWORD });

    expect(response.status).toBe(200);
    expect(userOf(response).email).toBe(EMAIL);
  });

  it('refuses a wrong password', async () => {
    await createAccount();

    const response = await login({ email: EMAIL, password: 'WrongHorse2' });

    expect(response.status).toBe(401);
    expect(failureOf(response).error.code).toBe('INVALID_CREDENTIALS');
  });

  it('answers an unknown email exactly like a wrong password', async () => {
    await createAccount();

    const wrongPassword = await login({ email: EMAIL, password: 'WrongHorse2' });
    const unknownEmail = await login({ email: 'nobody@example.test', password: PASSWORD });

    expect(unknownEmail.status).toBe(401);
    expect(failureOf(unknownEmail).error.code).toBe('INVALID_CREDENTIALS');
    expect(failureOf(unknownEmail).error.message).toBe(failureOf(wrongPassword).error.message);
  });

  it('reports the missing fields in one response', async () => {
    const response = await login({});

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');

    const fields = (failureOf(response).error.details ?? []).map((entry) => entry.field);

    expect(fields).toEqual(expect.arrayContaining(['email', 'password']));
  });

  it('rejects a field the endpoint does not accept', async () => {
    const response = await login({ email: EMAIL, password: PASSWORD, role: 'ADMIN' });

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
    expect(JSON.stringify(failureOf(response).error)).toContain('role');
  });
});
