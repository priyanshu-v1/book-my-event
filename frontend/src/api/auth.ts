import type { LoginCredentials, RegistrationInput, Session, User } from '../types/auth';
import { request } from './client';

/**
 * The auth endpoints (`specs/02-authentication.md`), as the calls the rest of the app makes.
 *
 * Both are public, so neither carries the session's token — which is also what keeps the `401` a
 * refused login answers with from being read as a session that has ended. Registering answers the
 * account alone, so the registration screen signs the new account in over the login endpoint with
 * the credentials it is still holding.
 */
export function login(credentials: LoginCredentials): Promise<Session> {
  return request<Session>('/auth/login', {
    method: 'POST',
    body: credentials,
    attachToken: false,
  });
}

export async function register(account: RegistrationInput): Promise<User> {
  const { user } = await request<{ user: User }>('/auth/register', {
    method: 'POST',
    body: account,
    attachToken: false,
  });

  return user;
}
