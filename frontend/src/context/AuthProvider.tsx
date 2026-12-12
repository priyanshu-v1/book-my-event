import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { login } from '../api/auth';
import { onUnauthenticated } from '../api/client';
import { clearStoredSession, readStoredSession, storeSession } from '../lib/sessionStorage';
import type { LoginCredentials, Session } from '../types/auth';
import { AuthContext } from './authContext';
import type { AuthContextValue } from './authContext';

/**
 * Holds the session for the whole application (`specs/06`, "Session" and "Cache rules").
 *
 * A session starts by signing in and is restored from the browser's storage on the first render, so
 * a page load needs no request; it ends on signing out, and it ends when a request carrying the
 * token is refused — the client reports that refusal here rather than clearing a session it does not
 * own.
 *
 * Every way of ending one is the same piece of work: forget the two entries, forget the session, and
 * clear the cached data, because what the last visitor could see has nothing to do with the next
 * one. Signing in clears it too, for the same reason.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(() => readStoredSession());

  const endSession = useCallback(() => {
    clearStoredSession();
    setSession(null);
    queryClient.clear();
  }, [queryClient]);

  const signIn = useCallback(
    async (credentials: LoginCredentials) => {
      const signedIn = await login(credentials);

      storeSession(signedIn);
      setSession(signedIn);
      queryClient.clear();
    },
    [queryClient],
  );

  useEffect(() => onUnauthenticated(endSession), [endSession]);

  const value = useMemo<AuthContextValue>(
    () => ({ session, user: session?.user ?? null, signIn, signOut: endSession }),
    [session, signIn, endSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
