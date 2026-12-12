import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { storeSession } from '../lib/sessionStorage';
import { TEST_ADMIN_SESSION, TEST_SESSION, TEST_USER } from '../test/mocks/handlers';
import { renderWithProviders } from '../test/renderWithProviders';
import { AppHeader } from './AppHeader';

/** The header, rendered at one route so a destination can be the one the visitor is on. */
function renderHeader(path = '/') {
  return renderWithProviders(
    <MemoryRouter initialEntries={[path]}>
      <AppHeader />
    </MemoryRouter>,
  );
}

/**
 * The application header (`specs/06`, "Layout and navigation").
 *
 * The header carries the product name, the destinations and the session controls, and what it shows
 * is decided by who is signed in: the admin entry appears for an administrator alone, and a visitor
 * with no session has nothing to navigate with. Hiding an entry is a convenience rather than a
 * protection (`specs/06`, "Business rules" 7) — the route guards and the API keep anyone away from
 * what they may not use, while this decides only what is rendered.
 */
describe('AppHeader', () => {
  it('shows the product name, which leads back to the dashboard', () => {
    renderHeader();

    expect(screen.getByRole('link', { name: 'Book My Event' })).toHaveAttribute('href', '/');
  });

  it('shows the destinations a signed-in visitor may use', () => {
    storeSession(TEST_SESSION);

    renderHeader();

    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'My bookings' })).toBeVisible();
  });

  it('shows the admin destination to an administrator', () => {
    storeSession(TEST_ADMIN_SESSION);

    renderHeader();

    expect(screen.getByRole('link', { name: 'Admin events' })).toBeVisible();
  });

  it('keeps the admin destination away from a normal user', () => {
    storeSession(TEST_SESSION);

    renderHeader();

    expect(screen.getByRole('link', { name: 'My bookings' })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Admin events' })).not.toBeInTheDocument();
  });

  it('marks the destination the visitor is on as the current one', () => {
    storeSession(TEST_SESSION);

    renderHeader('/bookings');
    const current = screen.getByRole('link', { name: 'My bookings' });

    expect(current).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');
  });

  it('shows who is signed in, and ends the session when they sign out', async () => {
    const user = userEvent.setup();
    storeSession(TEST_SESSION);

    renderHeader();
    expect(screen.getByText(TEST_USER.name)).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(screen.queryByText(TEST_USER.name)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'My bookings' })).not.toBeInTheDocument();
  });

  it('shows nothing but the product name to a visitor with no session', () => {
    renderHeader();

    expect(screen.getByRole('link', { name: 'Book My Event' })).toBeVisible();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
