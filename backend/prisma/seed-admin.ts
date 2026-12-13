import { EnvValidationError, loadSeedEnv } from '../src/config/env.js';
import { prisma } from '../src/database/prisma.js';
import { hashPassword } from '../src/modules/auth/password.js';

/**
 * Creates the admin account named by the environment, or reuses the one already there.
 *
 * Seeding is the only way an admin comes into existence (`specs/02-authentication.md`), so the
 * credentials arrive as an argument instead of being read where this function stands: the entry point
 * hands over the process environment and a test hands over its own, and no credential is ever written
 * in source.
 *
 * An account that already holds the admin email is preserved and reused: nothing about it is written,
 * so a name or password changed after seeding survives a later run (`specs/01-data-model.md`,
 * "Seeding"). The read happens first for exactly that reason — an upsert would still touch the row and
 * move its `updatedAt`, which is a change the rule does not allow and no operator asked for.
 *
 * That email identifies the account the way it identifies a login, so an account holding it that is
 * not an admin cannot be reused without being overwritten — the one thing this seed never does. It
 * refuses instead, naming the variable the operator has to change.
 *
 * @throws {EnvValidationError} when a credential is missing or unusable, or when `ADMIN_EMAIL` is
 * already held by an account that is not an admin.
 */
export async function seedAdmin(source: NodeJS.ProcessEnv = process.env) {
  const { name, email, password } = loadSeedEnv(source);
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    if (existing.role !== 'ADMIN') {
      throw new EnvValidationError([
        {
          path: 'ADMIN_EMAIL',
          message: 'ADMIN_EMAIL is already held by an account that is not an admin',
        },
      ]);
    }

    return existing;
  }

  const passwordHash = await hashPassword(password);

  return prisma.user.create({
    data: { name, email, passwordHash, role: 'ADMIN' },
  });
}
