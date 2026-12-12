import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from './App';
import { renderWithProviders } from './test/renderWithProviders';

/**
 * The route table (`specs/06`, "Screens and routes").
 *
 * One shared layout wraps every route, so every screen renders inside the header, and a route the
 * table does not answer is the not-found screen rather than a blank page. The app renders the real
 * router here, which is why a case states the address it visits; the screens and the guards that
 * protect them arrive with the tasks that build them, so every address is an unknown one today
 * (`RequireAuth` and `RequireAdmin` are pinned by their own suites in the meantime).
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
});
