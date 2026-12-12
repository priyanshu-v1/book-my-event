import { screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { storeSession } from '../lib/sessionStorage';
import { TEST_SESSION } from '../test/mocks/handlers';
import { renderWithProviders } from '../test/renderWithProviders';
import { RequireAuth } from './RequireAuth';

/** The screen the guard protects, and the one it sends a visitor without a session to. */
function MyBookings() {
  return <p>My bookings</p>;
}

function LoginScreen() {
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  return (
    <div>
      <h1>Sign in</h1>
      {from ? <p>Continue to {from}</p> : null}
    </div>
  );
}

function renderGuardedScreen() {
  return renderWithProviders(
    <MemoryRouter initialEntries={['/bookings']}>
      <Routes>
        <Route element={<RequireAuth />}>
          <Route path="/bookings" element={<MyBookings />} />
        </Route>
        <Route path="/login" element={<LoginScreen />} />
      </Routes>
    </MemoryRouter>,
  );
}

/**
 * The guard that keeps a visitor without a session off a screen (`specs/06`, "Screens and routes").
 *
 * A guest who reaches a protected route is sent to login rather than shown the screen, and the route
 * they were going to travels with them, so signing in can return them to it. Hiding an entry in the
 * navigation is not what does this (`specs/06`, "Business rules" 7), and the API is what keeps anyone
 * out of the data.
 */
describe('RequireAuth', () => {
  it('sends a visitor without a session to the login screen', () => {
    renderGuardedScreen();

    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    expect(screen.queryByText('My bookings')).not.toBeInTheDocument();
  });

  it('keeps the route the visitor was going to, so signing in can return them', () => {
    renderGuardedScreen();

    expect(screen.getByText('Continue to /bookings')).toBeVisible();
  });

  it('shows the screen to a visitor who has a session', () => {
    storeSession(TEST_SESSION);

    renderGuardedScreen();

    expect(screen.getByText('My bookings')).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Sign in' })).not.toBeInTheDocument();
  });
});
