import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { storeSession } from '../lib/sessionStorage';
import { TEST_SESSION } from '../test/mocks/handlers';
import { renderWithProviders } from '../test/renderWithProviders';
import { AppLayout } from './AppLayout';

/** The reason a guard sends a visitor to the dashboard with (`RequireAdmin`). */
const NOTICE = 'That screen is for administrators.';

/** The screen the layout wraps, which prints the reason its history entry carries. */
function Screen({ title }: { title: string }) {
  const location = useLocation();

  return (
    <>
      <h1>{title}</h1>
      <Link to="/bookings">Go to my bookings</Link>
      <p>{`state: ${JSON.stringify(location.state)}`}</p>
    </>
  );
}

/** The layout at one route, with the reason a guard might have carried in its history entry. */
function renderLayout(
  entry: { pathname: string; state?: { notice?: string } } = { pathname: '/' },
) {
  return renderWithProviders(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Screen title="Dashboard" />} />
          <Route path="/bookings" element={<Screen title="My bookings" />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

/**
 * The shared layout (`specs/06`, "Layout and navigation" and "Feedback and states").
 *
 * Every screen renders inside it, so it owns what they all share: the header above the page, and the
 * one place a reason a guard carried is shown. That reason travels in the history entry the guard
 * replaced, so it is read once, dropped from the entry — a fresh visit does not repeat a message
 * about a screen the visitor has already been sent to — and stops being shown as soon as they move
 * on, because it explains the screen they were looking at rather than being a message of their own.
 */
describe('AppLayout', () => {
  it('shows the application header above the screen', () => {
    storeSession(TEST_SESSION);

    renderLayout();

    expect(screen.getByRole('banner')).toBeVisible();
    expect(
      within(screen.getByRole('main')).getByRole('heading', { name: 'Dashboard' }),
    ).toBeVisible();
  });

  it('shows the reason a guard carried', () => {
    storeSession(TEST_SESSION);

    renderLayout({ pathname: '/', state: { notice: NOTICE } });

    expect(screen.getByText(NOTICE)).toBeVisible();
  });

  it('drops the reason from the entry, while still showing it once', async () => {
    storeSession(TEST_SESSION);

    renderLayout({ pathname: '/', state: { notice: NOTICE } });

    expect(await screen.findByText('state: null')).toBeVisible();
    expect(screen.getByText(NOTICE)).toBeVisible();
  });

  it('stops showing the reason once the visitor moves on', async () => {
    const user = userEvent.setup();
    storeSession(TEST_SESSION);

    renderLayout({ pathname: '/', state: { notice: NOTICE } });
    await user.click(screen.getByRole('link', { name: 'Go to my bookings' }));

    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument();
    expect(
      within(screen.getByRole('main')).getByRole('heading', { name: 'My bookings' }),
    ).toBeVisible();
  });

  it('shows no reason when a guard carried none', () => {
    storeSession(TEST_SESSION);

    renderLayout();

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
