import { QueryClient } from '@tanstack/react-query';
import { renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { request } from '../api/client';
import { readStoredSession, storeSession } from '../lib/sessionStorage';
import { TEST_API_BASE_URL, TEST_SESSION, TEST_USER } from '../test/mocks/handlers';
import { server } from '../test/mocks/server';
import { renderWithProviders } from '../test/renderWithProviders';
import { useAuth } from './authContext';

/**
 * The session, which is what every screen is rendered from (`specs/06`, "Session").
 *
 * Signing in is the only way it starts and signing out is the whole of ending it, because the API is
 * stateless; a page load restores it from the browser's storage with no request of its own; and the
 * first protected request is what tests a restored token, so the answer to one is what ends a session
 * that is no longer good. A `403` is not that answer — it is a permission, not a session, problem.
 */
const CREDENTIALS = { email: 'ada@bookmyevent.test', password: 'correct-horse' };

/** The header and the login form, as far as this suite is concerned. */
function SessionProbe({ onSignInRefused }: { onSignInRefused?: (error: unknown) => void }) {
  const { user, signIn, signOut } = useAuth();

  return (
    <div>
      <p>{user ? `Signed in as ${user.name}` : 'Signed out'}</p>
      <button
        type="button"
        onClick={() => {
          void signIn(CREDENTIALS).catch((error: unknown) => onSignInRefused?.(error));
        }}
      >
        Sign in
      </button>
      <button type="button" onClick={signOut}>
        Sign out
      </button>
    </div>
  );
}

/** Stands in for the hooks that will make the app's protected requests. */
function ProtectedRequestProbe() {
  const { user } = useAuth();

  async function loadBookings() {
    try {
      await request('/bookings/me');
    } catch {
      // The refusal is not what the case asserts: the session it takes with it is.
    }
  }

  return (
    <div>
      <p>{user ? `Signed in as ${user.name}` : 'Signed out'}</p>
      <button type="button" onClick={() => void loadBookings()}>
        Load my bookings
      </button>
    </div>
  );
}

describe('AuthProvider', () => {
  it('restores a stored session on the first render, with no request', () => {
    storeSession(TEST_SESSION);

    renderWithProviders(<SessionProbe />);

    // The name the API answered at sign-in is on screen before anything could have been fetched, and
    // a request the suite does not describe already fails the test.
    expect(screen.getByText(`Signed in as ${TEST_USER.name}`)).toBeVisible();
  });

  it('signs a visitor in and keeps the session', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SessionProbe />);

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(screen.getByText(`Signed in as ${TEST_USER.name}`)).toBeVisible();
    expect(readStoredSession()).toEqual(TEST_SESSION);
  });

  it('clears the cached data a previous visitor left when somebody signs in', async () => {
    const user = userEvent.setup();
    const queryClient = new QueryClient();
    queryClient.setQueryData(['events'], [{ id: 'a-previous-visitor' }]);
    renderWithProviders(<SessionProbe />, queryClient);

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(queryClient.getQueryData(['events'])).toBeUndefined();
  });

  it('discards the session and the cached data when a visitor signs out', async () => {
    const user = userEvent.setup();
    const queryClient = new QueryClient();
    storeSession(TEST_SESSION);
    queryClient.setQueryData(['bookings'], [{ id: 'a-signed-in-visitor' }]);
    renderWithProviders(<SessionProbe />, queryClient);

    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(screen.getByText('Signed out')).toBeVisible();
    expect(readStoredSession()).toBeNull();
    expect(queryClient.getQueryData(['bookings'])).toBeUndefined();
  });

  it('ends the session when a protected request is refused', async () => {
    const user = userEvent.setup();
    const queryClient = new QueryClient();
    storeSession(TEST_SESSION);
    queryClient.setQueryData(['bookings'], [{ id: 'a-stale-visitor' }]);
    server.use(
      http.get(`${TEST_API_BASE_URL}/bookings/me`, () =>
        HttpResponse.json(
          { success: false, error: { code: 'UNAUTHENTICATED', message: 'Your session ended.' } },
          { status: 401 },
        ),
      ),
    );
    renderWithProviders(<ProtectedRequestProbe />, queryClient);

    await user.click(screen.getByRole('button', { name: 'Load my bookings' }));

    await waitFor(() => {
      expect(screen.getByText('Signed out')).toBeVisible();
    });
    expect(readStoredSession()).toBeNull();
    expect(queryClient.getQueryData(['bookings'])).toBeUndefined();
  });

  it('leaves the session alone when the API refuses a sign-in', async () => {
    const user = userEvent.setup();
    const refused = vi.fn();
    storeSession(TEST_SESSION);
    server.use(
      http.post(`${TEST_API_BASE_URL}/auth/login`, () =>
        HttpResponse.json(
          {
            success: false,
            error: { code: 'INVALID_CREDENTIALS', message: 'Email and password do not match.' },
          },
          { status: 401 },
        ),
      ),
    );
    renderWithProviders(<SessionProbe onSignInRefused={refused} />);

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(refused).toHaveBeenCalledTimes(1);
    });
    expect(refused).toHaveBeenCalledWith(expect.objectContaining({ code: 'INVALID_CREDENTIALS' }));
    expect(readStoredSession()).toEqual(TEST_SESSION);
    expect(screen.getByText(`Signed in as ${TEST_USER.name}`)).toBeVisible();
  });

  it('refuses to be used outside the provider', () => {
    expect(() => renderHook(() => useAuth())).toThrow('useAuth must be used inside AuthProvider');
  });
});
