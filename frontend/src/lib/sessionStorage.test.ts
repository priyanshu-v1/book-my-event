import { describe, expect, it } from 'vitest';

import type { Session } from '../types/auth';
import { clearStoredSession, readStoredSession, storeSession } from './sessionStorage';

const TOKEN_KEY = 'book-my-event:access-token';
const USER_KEY = 'book-my-event:user';

const SESSION: Session = {
  token: 'a-stored-token',
  user: {
    id: '6f1e2d3c-4b5a-4978-8a9b-0c1d2e3f4a5b',
    name: 'Ada Lovelace',
    email: 'ada@bookmyevent.test',
    role: 'USER',
    createdAt: '2026-12-01T09:00:00.000Z',
  },
};

/**
 * The session's two browser entries (`specs/06`, "Session").
 *
 * The keys are the contract, because they are what a page load restores a session from: the token
 * under one entry and the user it renders with under the other. The user is read back through a JSON
 * document the app wrote, so an entry that is not a session has to be reported as one, not passed on
 * to a screen that would render a name that is not there.
 */
describe('session storage', () => {
  it('keeps the token and the user under the session keys', () => {
    storeSession(SESSION);

    expect(localStorage.getItem(TOKEN_KEY)).toBe(SESSION.token);
    expect(localStorage.getItem(USER_KEY)).toBe(JSON.stringify(SESSION.user));
  });

  it('reads a stored session back', () => {
    storeSession(SESSION);

    expect(readStoredSession()).toEqual(SESSION);
  });

  it('reads nothing when only one of the two entries is there', () => {
    storeSession(SESSION);
    localStorage.removeItem(USER_KEY);

    expect(readStoredSession()).toBeNull();
  });

  it('reads nothing when an entry is not readable text', () => {
    localStorage.setItem(TOKEN_KEY, SESSION.token);
    localStorage.setItem(USER_KEY, 'not json');

    expect(readStoredSession()).toBeNull();
  });

  it('reads nothing when an entry is not the session it should be', () => {
    localStorage.setItem(TOKEN_KEY, SESSION.token);
    localStorage.setItem(USER_KEY, '{ "id": "6f1e2d3c" }');

    expect(readStoredSession()).toBeNull();
  });

  it('discards both entries', () => {
    storeSession(SESSION);

    clearStoredSession();

    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(USER_KEY)).toBeNull();
  });
});
