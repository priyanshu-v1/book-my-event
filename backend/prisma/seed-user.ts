import { loadSeedUserEnv } from '../src/config/env.js';
import { prisma } from '../src/database/prisma.js';
import { hashPassword } from '../src/modules/auth/password.js';

/**
 * Creates or refreshes the demo normal user the environment names.
 *
 * A seeded database needs an account to book with as much as it needs an admin: the dashboard, the
 * booking flow and My Bookings are all read as a normal user, and registering one by hand in every
 * fresh database is a step that exists only to be repeated. Everyone else still registers through the
 * API (`specs/01-data-model.md`), and the credentials arrive as an argument instead of being read
 * where this function stands: the entry point hands over the process environment and a test hands
 * over its own, so no credential is ever written in source.
 *
 * Running it again refreshes that same account through the email it is keyed on, which is what keeps a
 * re-seeded database free of duplicate users however many times the seed runs. It writes the name
 * beside the password, while `seed-admin.ts` — the other account the seed owns — reuses the admin
 * it finds and refreshes that account's password alone.
 */
export async function seedUser(source: NodeJS.ProcessEnv = process.env) {
  const { name, email, password } = loadSeedUserEnv(source);
  const passwordHash = await hashPassword(password);

  return prisma.user.upsert({
    where: { email },
    create: { name, email, passwordHash, role: 'USER' },
    update: { name, passwordHash, role: 'USER' },
  });
}
