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
 * An account that already holds the admin email is reused rather than recreated: the row, its id
 * and its `createdAt` survive every run. Each run refreshes its password from `ADMIN_PASSWORD`, so
 * a changed password takes effect on the next seed (`specs/01-data-model.md`, "Seeding"). Only the
 * password is written — the account's name, role and other details stay as they stand, because a
 * credential change is not a rename. The read comes first so the seed can tell an account it may
 * reuse from an email it must refuse.
 *
 * That email identifies the account the way it identifies a login, so an account holding it that is
 * not an admin is refused rather than promoted, naming the variable the operator has to change — a
 * refusal raised before anything is hashed or written.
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

    return prisma.user.update({
      where: { id: existing.id },
      data: { passwordHash: await hashPassword(password) },
    });
  }

  const passwordHash = await hashPassword(password);

  return prisma.user.create({
    data: { name, email, passwordHash, role: 'ADMIN' },
  });
}
