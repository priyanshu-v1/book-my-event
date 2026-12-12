import { createContext, useContext } from 'react';

import type { LoginCredentials, Session, User } from '../types/auth';

/**
 * Where the session lives, and the one thing every screen reads it from (`specs/06`, "Session").
 *
 * `session` is the token and the user copy together, because the app holds one thing rather than
 * two; `user` is that same copy for a header, a greeting or a navigation entry to read. Signing in
 * is the only way a session starts and signing out is the whole of ending it, since the API is
 * stateless. The copy is never a statement of identity — the API reads the role from the token on
 * every protected call — so nothing here settles what the caller may do.
 */
export interface AuthContextValue {
  readonly session: Session | null;
  readonly user: User | null;
  readonly signIn: (credentials: LoginCredentials) => Promise<void>;
  readonly signOut: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

/** The session of the screen that is asking, or an explanation of the provider it is missing. */
export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);

  if (!value) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return value;
}
