import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from './App';
import { renderWithProviders } from './test/renderWithProviders';

/**
 * The route table (`specs/06`, "Screens and routes").
 *
 * One shared layout wraps every route, so every screen renders inside the header, and a route the
 * table does not answer is the not-found screen rather than a blank page. The app renders the real
 * router here, which is why a case states the address it visits. The login and registration routes
 * are mounted and are where a guest reaches those two screens; the screens the later phases build
 * arrive with the tasks that own them (`RequireAuth` and `RequireAdmin` are pinned by their own
 * suites in the meantime).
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
