import jwt from 'jsonwebtoken';

import { getEnv } from '../../config/env.js';
import { AppError, ErrorCode } from '../../errors/app-error.js';

/**
 * Issuing and reading the access token (`specs/02-authentication.md`).
 *
 * The payload stays minimal — the user id and the role — because the API is stateless: a token is
 * the whole identity of a request, so nothing is looked up per request and nothing can go stale
 * between a login and the last use of the token it issued.
 */

/** The roles a token may carry (`specs/01-data-model.md`). */
export type Role = 'USER' | 'ADMIN';

/** The caller a verified token identifies. */
export interface AuthUser {
  readonly id: string;
  readonly role: Role;
}

/** The one algorithm this API signs with, pinned so a token cannot ask to be verified otherwise. */
const ALGORITHM = 'HS256';

/** Signs a token for `user` that expires after the configured lifetime. */
export function signToken(user: AuthUser): string {
  const { jwtSecret, jwtExpiresInSeconds } = getEnv();

  return jwt.sign({ sub: user.id, role: user.role }, jwtSecret, {
    algorithm: ALGORITHM,
    expiresIn: jwtExpiresInSeconds,
  });
}

/**
 * The caller `token` identifies.
 *
 * Every way a token can fail is the same failure — missing, malformed, signed with another secret,
 * expired, or carrying something other than a known id and role — because `specs/02` treats an
 * expired token exactly like a missing one and the client must not learn which it was.
 *
 * @throws {AppError} UNAUTHENTICATED when the token does not identify a caller.
 */
export function verifyToken(token: string): AuthUser {
  let payload: unknown;

  try {
    payload = jwt.verify(token, getEnv().jwtSecret, { algorithms: [ALGORITHM] });
  } catch {
    throw new AppError(ErrorCode.UNAUTHENTICATED);
  }

  if (!isTokenPayload(payload)) {
    throw new AppError(ErrorCode.UNAUTHENTICATED);
  }

  return { id: payload.sub, role: payload.role };
}

/** The claims this API issues, as the token carries them. */
interface TokenPayload {
  readonly sub: string;
  readonly role: Role;
}

/** Whether a decoded token carries the id and the role this API issues. */
function isTokenPayload(payload: unknown): payload is TokenPayload {
  if (typeof payload !== 'object' || payload === null) {
    return false;
  }

  const claims = payload as Record<string, unknown>;

  return typeof claims.sub === 'string' && isRole(claims.role);
}

/** Whether `value` is one of the two roles a caller can have. */
function isRole(value: unknown): value is Role {
  return value === 'USER' || value === 'ADMIN';
}
