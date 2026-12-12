/**
 * The account contract of `specs/02-authentication.md`, as far as the SPA reads it.
 *
 * `UserRole` mirrors the roles the API issues: the list is the single definition and the type is
 * derived from it, so a comparison cannot quietly mistype a role that the API would never send. A
 * `Session` is what a login answers with — the token and the user it belongs to — which is also the
 * pair the browser keeps, and the token is the only part of it the API reads back.
 */

/** The roles the API issues. Registration always produces the first of them. */
export const USER_ROLES = ['USER', 'ADMIN'] as const;

export type UserRole = (typeof USER_ROLES)[number];

/** An account, as `data.user` reports it. Credential fields never leave the server. */
export interface User {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: UserRole;
  readonly createdAt: string;
}

/** A login's answer: the token, and the user it belongs to. */
export interface Session {
  readonly token: string;
  readonly user: User;
}

/** The body of `POST /api/auth/login`. */
export interface LoginCredentials {
  readonly email: string;
  readonly password: string;
}

/** The body of `POST /api/auth/register`. */
export interface RegistrationInput {
  readonly name: string;
  readonly email: string;
  readonly password: string;
}
