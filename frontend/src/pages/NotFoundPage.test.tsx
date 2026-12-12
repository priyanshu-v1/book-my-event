import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { NotFoundPage } from './NotFoundPage';

/** The screen, rendered where a router gives its link somewhere to lead. */
function renderNotFound() {
  return render(
    <MemoryRouter>
      <NotFoundPage />
    </MemoryRouter>,
  );
}

/**
 * The not-found screen (`specs/06`, "Screens and routes").
 *
 * A route the table does not answer says so and offers one way back — the way to the dashboard,
 * which is where a signed-in visitor belongs and where a guest is sent on to login from by the guard
 * that protects it.
 */
describe('NotFoundPage', () => {
  it('says the address leads nowhere', () => {
    renderNotFound();

    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  });

  it('offers the way back to the dashboard', () => {
    renderNotFound();

    expect(screen.getByRole('link', { name: 'Back to the dashboard' })).toHaveAttribute(
      'href',
      '/',
    );
  });
});
