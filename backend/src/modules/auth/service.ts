import { AppError, ErrorCode } from '../../errors/app-error.js';
import type { User } from '../../generated/prisma/client.js';
import { hashPassword, verifyPassword } from './password.js';
import { findUserByEmail, insertUser } from './repository.js';
import type { LoginInput, RegisterInput } from './schema.js';
import { signToken } from './token.js';

/**
 * The rules of registration and login (`specs/02-authentication.md`).
 *
 * The account row never leaves this module: what a response carries is assembled here, so no
 * endpoint can hand out a credential by accident.
 */

/** The user a response carries — the contract fields of `specs/02`, and nothing else. */
export interface PublicUser {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: string;
  readonly createdAt: string;
}

/** What a login answers with: the token and the user it belongs to. */
export interface Session {
  readonly token: string;
  readonly user: PublicUser;
}

/** The fields of `user` a client may read; `specs/00` returns a timestamp as an ISO-8601 string. */
function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}

/**
 * Registers a new account (`specs/02`, registration).
 *
 * The email arrives normalised from the schema, so an account that already exists is found whatever
 * casing or whitespace the caller used, and the role is the one the database defaults to: a caller
 * has no way to ask for another.
 *
 * @throws {AppError} EMAIL_ALREADY_REGISTERED when the email is already taken.
 */
export async function registerUser(input: RegisterInput): Promise<PublicUser> {
  if (await findUserByEmail(input.email)) {
    throw new AppError(ErrorCode.EMAIL_ALREADY_REGISTERED);
  }

  const user = await insertUser({
    name: input.name,
    email: input.email,
    passwordHash: await hashPassword(input.password),
  });

  return toPublicUser(user);
}

/**
 * Logs an account in and issues its token (`specs/02`, login).
 *
 * An unknown email and a wrong password produce the same failure with the same message, so the
 * endpoint cannot be used to find out which addresses exist.
 *
 * @throws {AppError} INVALID_CREDENTIALS when the email and the password do not match.
 */
export async function loginUser(input: LoginInput): Promise<Session> {
  const user = await findUserByEmail(input.email);

  if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
    throw new AppError(ErrorCode.INVALID_CREDENTIALS);
  }

  return { token: signToken({ id: user.id, role: user.role }), user: toPublicUser(user) };
}
