import { screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { storeSession } from '../lib/sessionStorage';
import { TEST_SESSION } from '../test/mocks/handlers';
import { renderWithProviders } from '../test/renderWithProviders';
import { RequireGuest } from './RequireGuest';

/** The screen the guard wraps, and the dashboard it sends a signed-in visitor to. */
function SignInScreen() {
  return <h1>Sign in</h1>;
}

function Dashboard() {
  return <h1>Dashboard</h1>;
}

function renderGuardedScreen() {
  return renderWithProviders(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route element={<RequireGuest />}>
          <Route path="/login" element={<SignInScreen />} />
        </Route>
        <Route path="/" element={<Dashboard />} />
      </Routes>
    </MemoryRouter>,
  );
}

/**
 * The guard that keeps the authentication screens for a visitor with no session (`specs/06`,
 * "Screens and routes").
 *
 * A signed-in visitor who reaches login or registration is sent to the dashboard instead, because
 * there is nothing for them on those screens and signing in again as somebody else is not what they
 * came for. What the guard decides is which screen to render — the session is what says whether one
 * is signed in (`specs/06`, "Session" 1), and the API's answer is what keeps anyone out of the data.
 */
describe('RequireGuest', () => {
  it('shows the screen to a visitor with no session', () => {
    renderGuardedScreen();

    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });

  it('sends a signed-in visitor to the dashboard', () => {
    storeSession(TEST_SESSION);

    renderGuardedScreen();

    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Sign in' })).not.toBeInTheDocument();
  });
});
