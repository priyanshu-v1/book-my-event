import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Skeleton } from './Skeleton';

/**
 * The loading placeholder (`specs/06`, "Shared components" and "Feedback and states").
 *
 * A skeleton is decoration: it takes the shape of the content that is coming and says nothing
 * itself, so it is hidden from assistive technology, and announcing what is loading belongs to the
 * loading state that holds it. It carries no role a suite could query, which is why the case asks
 * for it by test id.
 */
describe('Skeleton', () => {
  it('is hidden from assistive technology', () => {
    render(<Skeleton data-testid="placeholder" />);

    expect(screen.getByTestId('placeholder')).toHaveAttribute('aria-hidden', 'true');
  });
});
