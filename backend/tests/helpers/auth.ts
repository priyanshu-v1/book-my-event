import request from 'supertest';

import { dataOf } from './response.js';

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
