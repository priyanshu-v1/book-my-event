import request from 'supertest';

import { signToken, type Role } from '../../src/modules/auth/token.js';
import { dataOf } from './response.js';

/**
 * The identity a suite works with: the user shape `data.user` carries, and the token a protected
 * endpoint expects.
 *
 * A token is signed rather than logged in for, because the guard reads the caller from the token
 * alone — nothing is looked up per request — so a suite that needs an admin or a normal caller does
 * not have to create an account first.
 */

/** A well-formed identifier for a caller that need not exist, since no request reads the row. */
const CALLER_ID = '0195f7c2-1d3a-7a4b-8f2e-9c0d1e2f3a4b';

/** A token the API's own secret signs, for a caller holding `role`. */
export function tokenFor(role: Role, id = CALLER_ID): string {
  return signToken({ id, role });
}

/**
 * The user shape `data.user` carries (`specs/02-authentication.md`).
 *
 * Registration and login both answer with it, so the contract is stated once: the fields a client
 * may read, and never a credential. `createdAt` is an ISO-8601 string, like every timestamp the API
 * returns.
 */
export interface PublicUser {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: string;
  readonly createdAt: string;
}

/** The user a success response carries. */
export function userOf(response: request.Response): PublicUser {
  return dataOf<{ user: PublicUser }>(response).user;
}
