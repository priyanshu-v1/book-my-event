import bcrypt from 'bcrypt';
import { describe, expect, it } from 'vitest';

import { seedAdmin } from '../../prisma/seed-admin.js';
import { EnvValidationError } from '../../src/config/env.js';
import { prisma } from '../../src/database/prisma.js';
import { useTestDatabase } from '../helpers/database.js';

useTestDatabase();

/**
 * The seed script is the only way an admin account comes into existence (`specs/01-data-model.md`),
 * so it carries rules like any other part of the API: the credentials come from the environment, the
 * password is hashed the way a registered account's is, and running it again leaves one admin rather
 * than a second one or an unchanged first one.
 */

const PASSWORD = 'ChangeMe123!';

function adminEnvironment(overrides: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  return {
    ADMIN_NAME: 'Book My Event Admin',
    ADMIN_EMAIL: 'admin@bookmyevent.test',
    ADMIN_PASSWORD: PASSWORD,
    ...overrides,
  };
}

/** Runs the seed and returns the issue paths of the environment error it is expected to raise. */
async function seedIssuesOf(source: NodeJS.ProcessEnv): Promise<readonly string[]> {
  try {
    await seedAdmin(source);
  } catch (error) {
    if (error instanceof EnvValidationError) {
      return error.issues.map((issue) => issue.path);
    }

    throw error;
  }

  throw new Error('seedAdmin accepted an environment that should have been rejected');
}

describe('seedAdmin', () => {
  it('creates the admin from the environment it is given', async () => {
    const admin = await seedAdmin(
      adminEnvironment({ ADMIN_NAME: '  Priya Raman  ', ADMIN_EMAIL: 'Priya@BookMyEvent.test' }),
    );

    expect(admin.name).toBe('Priya Raman');
    expect(admin.email).toBe('priya@bookmyevent.test');
    expect(admin.role).toBe('ADMIN');
    expect(await prisma.user.count()).toBe(1);
  });

  it('stores the password only as a bcrypt hash', async () => {
    const admin = await seedAdmin(adminEnvironment());

    expect(admin.passwordHash).not.toBe(PASSWORD);
    expect(admin.passwordHash).not.toContain(PASSWORD);
    await expect(bcrypt.compare(PASSWORD, admin.passwordHash)).resolves.toBe(true);
  });

  it('leaves one admin behind when it runs again, with the current values', async () => {
    await seedAdmin(adminEnvironment({ ADMIN_PASSWORD: 'FirstPassword1' }));

    const second = await seedAdmin(
      adminEnvironment({
        ADMIN_NAME: 'Second Admin',
        ADMIN_EMAIL: 'ADMIN@BookMyEvent.test',
        ADMIN_PASSWORD: 'SecondPassword2',
      }),
    );

    expect(await prisma.user.count()).toBe(1);
    expect(second.name).toBe('Second Admin');
    await expect(bcrypt.compare('SecondPassword2', second.passwordHash)).resolves.toBe(true);
    await expect(bcrypt.compare('FirstPassword1', second.passwordHash)).resolves.toBe(false);
  });

  it('refuses an incomplete environment and writes nothing', async () => {
    expect(await seedIssuesOf({})).toEqual(['ADMIN_NAME', 'ADMIN_EMAIL', 'ADMIN_PASSWORD']);
    expect(await seedIssuesOf(adminEnvironment({ ADMIN_EMAIL: 'not-an-email' }))).toEqual([
      'ADMIN_EMAIL',
    ]);

    expect(await prisma.user.count()).toBe(0);
  });
});
