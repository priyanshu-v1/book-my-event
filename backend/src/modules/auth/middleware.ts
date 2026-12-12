import type { NextFunction, Request, Response } from 'express';

import { AppError, ErrorCode } from '../../errors/app-error.js';
import { verifyToken, type AuthUser } from './token.js';

/**
 * Who is calling, and whether they may (`specs/02-authentication.md`).
 *
 * The guard reads the token, the admin check reads the role the token carries, and each states its
 * refusal with an error code so the central handler decides the status. Both are synchronous and
 * throw: Express 5 forwards a thrown error to the error handler exactly as it forwards a rejected
 * promise. `express.d.ts` gives the request the `user` field both of them work with.
 */

/** The scheme a protected request must use; RFC 7235 makes the scheme itself case-insensitive. */
const BEARER_TOKEN = /^Bearer\s+(.+)$/i;

/** The token a request carries, or undefined when the header is missing or not a bearer token. */
function bearerToken(authorization: string | undefined): string | undefined {
  const match = authorization === undefined ? null : BEARER_TOKEN.exec(authorization);

  return match?.[1];
}

/**
 * Identifies the caller from the bearer token, or refuses the request.
 *
 * @throws {AppError} UNAUTHENTICATED when the header is missing, is not a bearer token, or the token
 * does not verify.
 */
export function authenticate(request: Request, _response: Response, next: NextFunction): void {
  const token = bearerToken(request.headers.authorization);

  if (!token) {
    throw new AppError(ErrorCode.UNAUTHENTICATED);
  }

  request.user = verifyToken(token);

  next();
}

/**
 * Refuses a caller who is not an admin — with 403, not 401 and not 404 (`specs/02` rule 5).
 *
 * A request that carries no caller at all is refused as unauthenticated instead, so mounting this
 * without `authenticate` cannot turn a guest into a forbidden caller.
 *
 * @throws {AppError} UNAUTHENTICATED when no caller was identified, FORBIDDEN when the caller is not
 * an admin.
 */
export function requireAdmin(request: Request, _response: Response, next: NextFunction): void {
  const caller = request.user;

  if (!caller) {
    throw new AppError(ErrorCode.UNAUTHENTICATED);
  }

  if (caller.role !== 'ADMIN') {
    throw new AppError(ErrorCode.FORBIDDEN);
  }

  next();
}

/**
 * The caller a guarded route is serving.
 *
 * `authenticate` has already put the caller on the request by the time a controller runs, so this
 * hands it over as the type it is instead of making every handler ask whether it is there. The
 * check stays, because the field is optional: a handler mounted without `authenticate` would
 * otherwise read a caller nobody identified, and refusing that as unauthenticated keeps the
 * mistake a 401 rather than a 500.
 *
 * @throws {AppError} UNAUTHENTICATED when no caller was identified.
 */
export function callerOf(request: Request): AuthUser {
  const caller = request.user;

  if (!caller) {
    throw new AppError(ErrorCode.UNAUTHENTICATED);
  }

  return caller;
}
