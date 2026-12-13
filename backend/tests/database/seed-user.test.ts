import bcrypt from 'bcrypt';
import { describe, expect, it } from 'vitest';

import { seedUser } from '../../prisma/seed-user.js';
import { EnvValidationError } from '../../src/config/env.js';
import { prisma } from '../../src/database/prisma.js';
import { useTestDatabase } from '../helpers/database.js';

useTestDatabase();

/**
 * The demo normal user the seed creates, so a seeded database can be used end to end without
 * registering first (`specs/01-data-model.md`, "Seeding").
 *
 * The credentials arrive from the environment and the password is hashed the way a registered
 * account's is, exactly as the admin's are; the difference is what a re-run does — this writer
 * refreshes the account it is keyed on, which is what makes the credentials a reader is given keep
 * working. That a repeated run creates no duplicate is the guarantee
 * `seed-idempotency.test.ts` owns; what this suite pins is what a single run writes.
 */

const PASSWORD = 'BookMe123!';

function userEnvironment(overrides: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  return {
    USER_NAME: 'Book My Event User',
    USER_EMAIL: 'user@bookmyevent.test',
    USER_PASSWORD: PASSWORD,
    ...overrides,
  };
}

/**
 * Runs the demo-user seed and returns the issue paths of the environment error it is expected to
 * raise.
 */
async function seedIssuesOf(source: NodeJS.ProcessEnv): Promise<readonly string[]> {
  try {
    await seedUser(source);
  } catch (error) {
    if (error instanceof EnvValidationError) {
      return error.issues.map((issue) => issue.path);
    }

    throw error;
  }

  throw new Error('seedUser accepted an environment that should have been rejected');
}

describe('seedUser', () => {
  it('creates the demo user from the environment it is given', async () => {
    const user = await seedUser(
      userEnvironment({ USER_NAME: '  Arjun Mehta  ', USER_EMAIL: 'Arjun@BookMyEvent.test' }),
    );

    expect(user.name).toBe('Arjun Mehta');
    expect(user.email).toBe('arjun@bookmyevent.test');
    expect(user.role).toBe('USER');
    expect(await prisma.user.count()).toBe(1);
  });

  it('stores the password only as a bcrypt hash', async () => {
    const user = await seedUser(userEnvironment());

    expect(user.passwordHash).not.toBe(PASSWORD);
    expect(user.passwordHash).not.toContain(PASSWORD);
    await expect(bcrypt.compare(PASSWORD, user.passwordHash)).resolves.toBe(true);
  });

  it('refreshes the account it is keyed on when the credentials change', async () => {
    const first = await seedUser(userEnvironment({ USER_PASSWORD: 'FirstPassword1' }));

    // The email is spelled differently on purpose: the account is identified by the normalised email,
    // which is how a login finds it too.
    const second = await seedUser(
      userEnvironment({
        USER_NAME: 'Second User',
        USER_EMAIL: 'USER@BookMyEvent.test',
        USER_PASSWORD: 'SecondPassword2',
      }),
    );

    expect(second.id).toBe(first.id);
    expect(second.name).toBe('Second User');
    expect(second.email).toBe('user@bookmyevent.test');
    await expect(bcrypt.compare('SecondPassword2', second.passwordHash)).resolves.toBe(true);
    await expect(bcrypt.compare('FirstPassword1', second.passwordHash)).resolves.toBe(false);
  });

  it('refuses an incomplete environment and writes nothing', async () => {
    expect(await seedIssuesOf({})).toEqual(['USER_NAME', 'USER_EMAIL', 'USER_PASSWORD']);
    expect(await seedIssuesOf(userEnvironment({ USER_EMAIL: 'not-an-email' }))).toEqual([
      'USER_EMAIL',
    ]);

    expect(await prisma.user.count()).toBe(0);
  });
});
