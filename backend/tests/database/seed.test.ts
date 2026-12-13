import bcrypt from 'bcrypt';
import { describe, expect, it } from 'vitest';

import { seedAdmin } from '../../prisma/seed-admin.js';
import { EnvValidationError } from '../../src/config/env.js';
import { prisma } from '../../src/database/prisma.js';
import { useTestDatabase } from '../helpers/database.js';
import { createUser } from '../helpers/factories.js';

useTestDatabase();

/**
 * The seed script is the only way an admin account comes into existence (`specs/01-data-model.md`),
 * so it carries rules like any other part of the API: the credentials come from the environment, the
 * password is hashed the way a registered account's is, and an admin that is already there is
 * preserved and reused rather than recreated or overwritten.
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

  it('reuses the admin an earlier run created, leaving it untouched', async () => {
    const first = await seedAdmin(adminEnvironment({ ADMIN_PASSWORD: 'FirstPassword1' }));

    // The second environment spells the email differently on purpose: the account is identified by the
    // normalised email, which is how a login finds it too.
    const second = await seedAdmin(
      adminEnvironment({
        ADMIN_NAME: 'Second Admin',
        ADMIN_EMAIL: 'ADMIN@BookMyEvent.test',
        ADMIN_PASSWORD: 'SecondPassword2',
      }),
    );

    expect(await prisma.user.count()).toBe(1);
    expect(second.id).toBe(first.id);
    expect(second.name).toBe('Book My Event Admin');
    expect(second.passwordHash).toBe(first.passwordHash);
    expect(second.updatedAt).toEqual(first.updatedAt);
    await expect(bcrypt.compare('FirstPassword1', second.passwordHash)).resolves.toBe(true);
    await expect(bcrypt.compare('SecondPassword2', second.passwordHash)).resolves.toBe(false);
  });

  it('refuses an email held by an account that is not an admin, leaving it untouched', async () => {
    const user = await createUser('admin@bookmyevent.test');

    expect(await seedIssuesOf(adminEnvironment({ ADMIN_PASSWORD: 'NewPassword1' }))).toEqual([
      'ADMIN_EMAIL',
    ]);

    expect(await prisma.user.count()).toBe(1);
    expect(await prisma.user.findUnique({ where: { email: user.email } })).toEqual(user);
  });

  it('refuses an incomplete environment and writes nothing', async () => {
    expect(await seedIssuesOf({})).toEqual(['ADMIN_NAME', 'ADMIN_EMAIL', 'ADMIN_PASSWORD']);
    expect(await seedIssuesOf(adminEnvironment({ ADMIN_EMAIL: 'not-an-email' }))).toEqual([
      'ADMIN_EMAIL',
    ]);

    expect(await prisma.user.count()).toBe(0);
  });
});
