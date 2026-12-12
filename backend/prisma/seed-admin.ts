import { loadSeedEnv } from '../src/config/env.js';
import { prisma } from '../src/database/prisma.js';
import { hashPassword } from '../src/modules/auth/password.js';

/**
 * Creates or refreshes the admin account named by the environment.
 *
 * Seeding is the only way an admin comes into existence (`specs/02-authentication.md`), so the
 * credentials arrive as an argument instead of being read where this function stands: the entry point
 * hands over the process environment and a test hands over its own, and no credential is ever written
 * in source. Running it again updates that same account, so a changed name or password takes effect
 * rather than leaving a second admin behind.
 */
export async function seedAdmin(source: NodeJS.ProcessEnv = process.env) {
  const { name, email, password } = loadSeedEnv(source);
  const passwordHash = await hashPassword(password);

  return prisma.user.upsert({
    where: { email },
    create: { name, email, passwordHash, role: 'ADMIN' },
    update: { name, passwordHash, role: 'ADMIN' },
  });
}
