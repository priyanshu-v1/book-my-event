import bcrypt from 'bcrypt';

/**
 * Password hashing for the auth feature.
 *
 * The seed script creates the one account that never registers (`specs/02-authentication.md`), so it
 * hashes through here as well: an admin password and a registered password are stored the same way,
 * and the cost is raised in one place rather than in two. Ten is bcrypt's default — strong enough for
 * real credentials, and quick enough that hashing a handful of passwords does not slow the suite.
 */

const BCRYPT_ROUNDS = 10;

/** Hashes a plain password for storage. The plain value is never written anywhere. */
export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * Whether a plain password is the one behind `passwordHash`.
 *
 * The comparison is bcrypt's own, which is constant-time, so a wrong password cannot be narrowed
 * down by how long the answer took.
 */
export function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}
