import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LoadingState } from './LoadingState';
import { Skeleton } from './Skeleton';

/**
 * The loading state (`specs/06`, "Feedback and states").
 *
 * A screen says what it is doing while it is not showing content, and a grid loads as placeholder
 * shapes rather than as a bare spinner over an empty page. The announcement is what the placeholders
 * cannot make themselves, because they are decoration — which is why they sit inside this rather
 * than being asked to speak.
 */
describe('LoadingState', () => {
  it('says what is loading', () => {
    render(
      <LoadingState label="Loading events">
        <Skeleton />
      </LoadingState>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Loading events');
  });

  it('shows the placeholder shapes it is given', () => {
    render(
      <LoadingState label="Loading events">
        <Skeleton data-testid="placeholder" />
      </LoadingState>,
    );

    expect(screen.getByTestId('placeholder')).toBeVisible();
  });
});
