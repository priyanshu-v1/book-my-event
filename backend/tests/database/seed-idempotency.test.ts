import bcrypt from 'bcrypt';
import { describe, expect, it } from 'vitest';

import { seedAdmin } from '../../prisma/seed-admin.js';
import { seedSampleEvents } from '../../prisma/seed-events.js';
import { seedUser } from '../../prisma/seed-user.js';
import { prisma } from '../../src/database/prisma.js';
import { useTestDatabase } from '../helpers/database.js';

useTestDatabase();

/**
 * Seeding is idempotent (`specs/01-data-model.md`, "Seeding"): running it twice creates no duplicate
 * user and no duplicate event.
 *
 * Each writer is keyed on the unique business key of the row it writes — the email for an account,
 * the event code for an event — so the guarantee is that a run over a seeded database adds no row.
 * The admin's password is the one field a second run re-writes, and the case below pins that the
 * credential the environment names still verifies afterwards. The whole seed is driven here by
 * calling its three writers,
 * rather than `prisma/seed.ts`, which is a top-level-await script that also closes the connection;
 * the writers the entry point calls are the same functions. What each writer creates is its own
 * subject, left to the suites that own it — this one is about a second run alone.
 */

/** The credentials a run is given, so no case depends on the environment it happens to run in. */
const ADMIN_EMAIL = 'admin@bookmyevent.test';
const ADMIN_PASSWORD = '123456789';
const USER_EMAIL = 'user@bookmyevent.test';

const ADMIN_ENVIRONMENT: NodeJS.ProcessEnv = {
  ADMIN_NAME: 'Book My Event Admin',
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
};

const USER_ENVIRONMENT: NodeJS.ProcessEnv = {
  USER_NAME: 'Book My Event User',
  USER_EMAIL,
  USER_PASSWORD: 'BookMe123!',
};

/** The clock the sample events are read forward from, so a case states the dates it expects. */
const SEED_RUN = new Date('2026-12-13T10:00:00.000Z');

/** Every account's email, ordered, so a second row for a seeded address could not hide. */
async function emailsInDatabase(): Promise<string[]> {
  const users = await prisma.user.findMany({ select: { email: true }, orderBy: { email: 'asc' } });

  return users.map(({ email }) => email);
}

describe('running the seed twice', () => {
  it('creates one account per seeded email', async () => {
    const admin = await seedAdmin(ADMIN_ENVIRONMENT);
    const user = await seedUser(USER_ENVIRONMENT);

    const adminAgain = await seedAdmin(ADMIN_ENVIRONMENT);
    const userAgain = await seedUser(USER_ENVIRONMENT);

    expect(await emailsInDatabase()).toEqual([ADMIN_EMAIL, USER_EMAIL]);
    expect(adminAgain.id).toBe(admin.id);
    expect(userAgain.id).toBe(user.id);
  });

  it('keeps the admin credential the environment names working across repeated runs', async () => {
    const first = await seedAdmin(ADMIN_ENVIRONMENT);
    const second = await seedAdmin(ADMIN_ENVIRONMENT);

    expect(second.id).toBe(first.id);
    await expect(bcrypt.compare(ADMIN_PASSWORD, second.passwordHash)).resolves.toBe(true);
  });

  it('creates each sample event once', async () => {
    const first = await seedSampleEvents(SEED_RUN);
    const second = await seedSampleEvents(SEED_RUN);

    const stored = await prisma.event.findMany({ select: { eventCode: true } });

    expect(stored.map(({ eventCode }) => eventCode).sort()).toEqual(
      first.map(({ eventCode }) => eventCode).sort(),
    );
    expect(second.map(({ id }) => id).sort()).toEqual(first.map(({ id }) => id).sort());
  });

  it('leaves a sample event that has changed since the first run exactly as it is', async () => {
    const [sample] = await seedSampleEvents(SEED_RUN);

    // The seats a booking took and the cancellation an admin gave, as the application leaves them.
    const changed = await prisma.event.update({
      where: { id: sample.id },
      data: { seatsAvailable: 1, status: 'CANCELLED', cancelledAt: SEED_RUN },
    });

    const again = await seedSampleEvents(SEED_RUN);
    const stored = await prisma.event.findUniqueOrThrow({ where: { id: sample.id } });
    const reported = again.find(({ id }) => id === sample.id);

    expect(stored.seatsAvailable).toBe(1);
    expect(stored.status).toBe('CANCELLED');
    expect(stored.cancelledAt).toEqual(SEED_RUN);
    // Prisma refreshes `updatedAt` on any write, so its survival is the witness that the second run
    // wrote nothing — the proof the event suites read a refused request through as well.
    expect(stored.updatedAt).toEqual(changed.updatedAt);
    expect(reported?.seatsAvailable).toBe(1);
  });
});
