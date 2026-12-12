import { prisma } from '../../database/prisma.js';

/**
 * Data access for the auth feature (`specs/00` keeps data access in repositories).
 *
 * Finding an account by the email it was normalised to, and writing a new one, is all this feature
 * asks of the database; every decision about those rows belongs to the service.
 */

/** The account stored under `email`, or null. */
export function findUserByEmail(email: string) {
  return prisma.user.findUnique({ where: { email } });
}

/** The columns a registration writes; the database supplies the role and the timestamps. */
export interface NewUser {
  readonly name: string;
  readonly email: string;
  readonly passwordHash: string;
}

/** Stores a new account, which the schema defaults to the `USER` role. */
export function insertUser(user: NewUser) {
  return prisma.user.create({ data: user });
}
