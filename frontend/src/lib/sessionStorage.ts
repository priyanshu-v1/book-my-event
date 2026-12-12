import { USER_ROLES } from '../types/auth';
import type { Session, User, UserRole } from '../types/auth';

/**
 * The session's two browser entries (`specs/06`, "Session").
 *
 * The token is kept under one key and the user the login returned beside it under another, so a page
 * load restores both with no request of its own. Writing and clearing them is the session's to do;
 * reading the token is what the request module does before every call, so the session the app holds
 * and the token it sends are the same two entries.
 *
 * What comes back is checked before it is believed, because these entries are the browser's own: a
 * value that is not a session is reported as none rather than handed to a screen as a name that is
 * not there. The account is never read from here — the user is a copy a screen renders, and the
 * token is the only statement of identity the API answers about.
 */
const TOKEN_KEY = 'book-my-event:access-token';
const USER_KEY = 'book-my-event:user';

/** The session the browser is holding, or `null` when it is holding nothing usable. */
export function readStoredSession(): Session | null {
  const token = localStorage.getItem(TOKEN_KEY);
  const storedUser = localStorage.getItem(USER_KEY);

  if (!token || !storedUser) {
    return null;
  }

  const user = readStoredUser(storedUser);

  return user ? { token, user } : null;
}

/** Keeps the session until it is cleared, for the next page load to restore. */
export function storeSession(session: Session): void {
  localStorage.setItem(TOKEN_KEY, session.token);
  localStorage.setItem(USER_KEY, JSON.stringify(session.user));
}

/** Discards the session: the API is stateless, so there is nothing to revoke. */
export function clearStoredSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function readStoredUser(stored: string): User | null {
  try {
    const user: unknown = JSON.parse(stored);

    return isStoredUser(user) ? user : null;
  } catch {
    return null;
  }
}

function isStoredUser(value: unknown): value is User {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const user = value as Record<string, unknown>;

  return (
    typeof user.id === 'string' &&
    typeof user.name === 'string' &&
    typeof user.email === 'string' &&
    isUserRole(user.role) &&
    typeof user.createdAt === 'string'
  );
}

function isUserRole(value: unknown): value is UserRole {
  return USER_ROLES.some((role) => role === value);
}
