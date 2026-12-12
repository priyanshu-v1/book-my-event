import { screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { storeSession } from '../lib/sessionStorage';
import { TEST_ADMIN_SESSION, TEST_SESSION } from '../test/mocks/handlers';
import { renderWithProviders } from '../test/renderWithProviders';
import { RequireAdmin } from './RequireAdmin';

/** The screen the guard protects, and the one it sends a visitor who is not an admin to. */
function AdminEvents() {
  return <p>Admin events</p>;
}

function Dashboard() {
  const location = useLocation();
  const notice = (location.state as { notice?: string } | null)?.notice;

  return (
    <div>
      <h1>Dashboard</h1>
      {notice ? <p>{notice}</p> : null}
    </div>
  );
}

function renderGuardedScreen() {
  return renderWithProviders(
    <MemoryRouter initialEntries={['/admin/events']}>
      <Routes>
        <Route element={<RequireAdmin />}>
          <Route path="/admin/events" element={<AdminEvents />} />
        </Route>
        <Route path="/" element={<Dashboard />} />
      </Routes>
    </MemoryRouter>,
  );
}

/**
 * The guard that keeps the admin screens for an administrator (`specs/06`, "Screens and routes").
 *
 * The role it reads is the rendering copy the login answer left behind, which is a decision about
 * what to show and not an authorisation boundary: the API reads the role from the token on every
 * protected call, so a normal user who reached an admin screen would still be refused by it. The
 * visitor is sent to the dashboard rather than to login, because their session is not the problem,
 * and the reason travels with them.
 */
describe('RequireAdmin', () => {
  it('sends a signed-in normal user to the dashboard', () => {
    storeSession(TEST_SESSION);

    renderGuardedScreen();

    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    expect(screen.queryByText('Admin events')).not.toBeInTheDocument();
  });

  it('says why the screen is not theirs', () => {
    storeSession(TEST_SESSION);

    renderGuardedScreen();

    expect(screen.getByText(/for administrators/)).toBeVisible();
  });

  it('shows the screens to an administrator', () => {
    storeSession(TEST_ADMIN_SESSION);

    renderGuardedScreen();

    expect(screen.getByText('Admin events')).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Dashboard' })).not.toBeInTheDocument();
  });
});
