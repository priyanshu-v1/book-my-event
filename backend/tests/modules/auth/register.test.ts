import bcrypt from 'bcrypt';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { prisma } from '../../../src/database/prisma.js';
import { app } from '../../helpers/app.js';
import { userOf } from '../../helpers/auth.js';
import { useTestDatabase } from '../../helpers/database.js';
import { anyString, failureOf } from '../../helpers/response.js';

useTestDatabase();

/**
 * `POST /api/auth/register` (`specs/02-authentication.md`).
 *
 * The suite drives the real app over HTTP, so what it proves is the contract: the account that ends
 * up in the database and the user object the client is handed back — which never carries a
 * credential, and never lets the caller choose its own role.
 */

/** A registration that is valid in every field, before a case spoils one of them. */
const VALID = {
  name: 'Priya Raman',
  email: 'priya@example.test',
  password: 'CorrectHorse1',
};

/** `specs/01-data-model.md` makes the id a UUID, and Prisma generates the seventh version. */
const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function register(body: Record<string, unknown> = VALID) {
  return request(app).post('/api/auth/register').send(body);
}

/** The account as it was stored, so a case can assert what was written as well as what came back. */
function storedUser(email = VALID.email) {
  return prisma.user.findUniqueOrThrow({ where: { email } });
}

/** The fields a validation failure names, which is how a client learns what to fix. */
function invalidFieldsOf(response: request.Response): readonly string[] {
  return (failureOf(response).error.details ?? []).map((entry) => entry.field);
}

describe('POST /api/auth/register', () => {
  it('creates the account and answers with the user', async () => {
    const response = await register();

    expect(response.status).toBe(201);

    const user = userOf(response);
    const stored = await storedUser();

    expect(user.id).toMatch(UUID_V7);
    expect(user.id).toBe(stored.id);
    expect(user.name).toBe(VALID.name);
    expect(user.email).toBe(VALID.email);
    expect(user.role).toBe('USER');
    expect(user.createdAt).toBe(stored.createdAt.toISOString());
    expect(stored.role).toBe('USER');
  });

  it('stores the password only as a bcrypt hash and never returns it', async () => {
    const response = await register();
    const stored = await storedUser();

    expect(stored.passwordHash).not.toBe(VALID.password);
    expect(stored.passwordHash).not.toContain(VALID.password);
    await expect(bcrypt.compare(VALID.password, stored.passwordHash)).resolves.toBe(true);

    expect(JSON.stringify(response.body)).not.toContain(VALID.password);
    expect(JSON.stringify(response.body)).not.toContain(stored.passwordHash);
    expect(userOf(response)).not.toHaveProperty('passwordHash');
    expect(userOf(response)).not.toHaveProperty('password');
  });

  it('normalises the name and the email before storing them', async () => {
    const response = await register({
      ...VALID,
      name: '  Priya Raman  ',
      email: '  Priya@Example.Test  ',
    });

    expect(response.status).toBe(201);

    const user = userOf(response);
    const stored = await storedUser('priya@example.test');

    expect(user.name).toBe('Priya Raman');
    expect(user.email).toBe('priya@example.test');
    expect(stored.name).toBe('Priya Raman');
  });

  it('refuses a second registration with the same email', async () => {
    await register();

    const response = await register();

    expect(response.status).toBe(409);
    expect(failureOf(response).error.code).toBe('EMAIL_ALREADY_REGISTERED');
    expect(await prisma.user.count()).toBe(1);
  });

  it('refuses an email that differs only in case and surrounding whitespace', async () => {
    await register();

    const response = await register({ ...VALID, email: ' PRIYA@Example.test ' });

    expect(response.status).toBe(409);
    expect(failureOf(response).error.code).toBe('EMAIL_ALREADY_REGISTERED');
    expect(await prisma.user.count()).toBe(1);
  });

  it('reports every invalid field in one response', async () => {
    const response = await register({ name: '', email: 'not-an-email', password: 'short' });

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
    expect(invalidFieldsOf(response)).toEqual(
      expect.arrayContaining(['name', 'email', 'password']),
    );
  });

  it('reports a field it cannot work without', async () => {
    const response = await register({ email: VALID.email, password: VALID.password });

    expect(response.status).toBe(400);
    expect(failureOf(response).error.details).toContainEqual({
      field: 'name',
      message: anyString,
    });
  });

  it('rejects a password of seven characters and accepts one of eight', async () => {
    const tooShort = await register({ ...VALID, password: 'Short12' });

    expect(tooShort.status).toBe(400);
    expect(failureOf(tooShort).error.details).toContainEqual({
      field: 'password',
      message: anyString,
    });

    expect((await register({ ...VALID, password: 'Eight123' })).status).toBe(201);
  });

  it('cannot be used to register an admin', async () => {
    const response = await register({ ...VALID, role: 'ADMIN' });

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
    expect(JSON.stringify(failureOf(response).error)).toContain('role');
    expect(await prisma.user.count()).toBe(0);
  });

  it('writes nothing when the input is invalid', async () => {
    const response = await register({ name: 'Priya Raman' });

    expect(response.status).toBe(400);
    expect(await prisma.user.count()).toBe(0);
  });
});
