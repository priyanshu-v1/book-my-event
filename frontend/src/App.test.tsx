import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from './App';
import { readStoredSession, storeSession } from './lib/sessionStorage';
import { TEST_EVENT } from './test/fixtures/events';
import { TEST_ADMIN_SESSION, TEST_SESSION } from './test/mocks/handlers';
import { renderWithProviders } from './test/renderWithProviders';

/**
 * The route table (`specs/06`, "Screens and routes").
 *
 * One shared layout wraps every route, so every screen renders inside the header, and a route the
 * table does not answer is the not-found screen rather than a blank page. The app renders the real
 * router here, which is why a case states the address it visits. The login and registration routes
 * are mounted and are where a guest reaches those two screens, and the admin screens are mounted
 * under both guards, so an administrator reaches them and a normal user is sent to the dashboard
 * with the reason and without losing the session they are signed in with. What the navigation shows
 * a role is `AppHeader.test.tsx`'s subject and what each guard does on its own is its own suite's;
 * here the addresses are what is read, because a screen mounted outside a guard is the one mistake
 * neither of those suites can catch.
 */
function goTo(path: string) {
  window.history.pushState({}, '', path);
}

describe('App', () => {
  it('shows the application header above the screen', () => {
    goTo('/nowhere');

    renderWithProviders(<App />);

    expect(screen.getByRole('banner')).toBeVisible();
  });

  it('renders a route it does not know as the not-found screen, inside the layout', () => {
    goTo('/nowhere');

    renderWithProviders(<App />);

    expect(
      within(screen.getByRole('main')).getByRole('heading', { name: 'Page not found' }),
    ).toBeVisible();
  });

  it('shows the sign-in screen at the login address', () => {
    goTo('/login');

    renderWithProviders(<App />);

    expect(
      within(screen.getByRole('main')).getByRole('heading', { name: 'Sign in' }),
    ).toBeVisible();
  });

  it('shows the registration screen at the registration address', () => {
    goTo('/register');

    renderWithProviders(<App />);

    expect(
      within(screen.getByRole('main')).getByRole('heading', { name: 'Create an account' }),
    ).toBeVisible();
  });
});

/**
 * The reason a visitor who is not an administrator is sent to the dashboard with (`RequireAdmin`).
 *
 * The screen that was asked for is what this suite is about — that it is not shown, and that the
 * reason is — so the reason is read rather than pinned word for word, exactly as `AppLayout`'s own
 * suite reads it.
 */
const NOT_ADMIN = /for administrators/;

/** Visits one address, then renders the application the way `main.tsx` mounts it. */
function renderAt(path: string) {
  goTo(path);
  renderWithProviders(<App />);
}

/**
 * The dashboard, which is where a visitor who may not see an admin screen is sent: the screen they
 * asked for is replaced by the dashboard's own, the reason the guard carried is shown, and the
 * session is the one they signed in with — this is a permission answer rather than a session
 * problem (`specs/06`, "Session" 8), so both entries are still in the browser and the header still
 * offers to end the session.
 */
async function expectDashboard(): Promise<void> {
  expect(
    await within(screen.getByRole('main')).findByRole('heading', { name: 'Book My Event' }),
  ).toBeVisible();
  expect(screen.getByText(NOT_ADMIN)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Sign out' })).toBeVisible();
  expect(readStoredSession()).toEqual(TEST_SESSION);
}

/**
 * The admin screens (`specs/06`, "Screens and routes").
 *
 * All three sit under both guards, so each address is tried twice — once as the administrator the
 * screens are for, and once as a normal user who is sent to the dashboard instead. The two halves
 * are the same rule read in opposite directions ("Business rules" 7): hiding the navigation entry
 * is a convenience, the guard is what keeps a visitor off a screen, and a screen left outside the
 * guard is the one mistake a case per address catches and a single case would not.
 */
describe('the admin screens', () => {
  it('shows the event list to an administrator', async () => {
    storeSession(TEST_ADMIN_SESSION);

    renderAt('/admin/events');

    expect(await screen.findByRole('heading', { name: 'Admin events' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Admin events' })).toBeVisible();
  });

  it('shows the create form to an administrator', async () => {
    storeSession(TEST_ADMIN_SESSION);

    renderAt('/admin/events/new');

    expect(await screen.findByRole('heading', { name: 'Create an event' })).toBeVisible();
  });

  it('shows the edit form to an administrator', async () => {
    storeSession(TEST_ADMIN_SESSION);

    renderAt(`/admin/events/${TEST_EVENT.id}/edit`);

    expect(await screen.findByRole('heading', { name: 'Edit event' })).toBeVisible();
  });

  it('keeps a normal user off the event list, with the session intact', async () => {
    storeSession(TEST_SESSION);

    renderAt('/admin/events');

    await expectDashboard();
  });

  it('keeps a normal user off the create form, with the session intact', async () => {
    storeSession(TEST_SESSION);

    renderAt('/admin/events/new');

    await expectDashboard();
  });

  it('keeps a normal user off the edit form, with the session intact', async () => {
    storeSession(TEST_SESSION);

    renderAt(`/admin/events/${TEST_EVENT.id}/edit`);

    await expectDashboard();
  });
});
