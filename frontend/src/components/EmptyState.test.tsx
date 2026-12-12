import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Button } from './Button';
import { EmptyState } from './EmptyState';

/**
 * The empty state (`specs/06`, "Feedback and states").
 *
 * Zero matches is a state of its own rather than an error (`specs/04`), so the screen says what is
 * empty and what to do next, and offers the control that does it where the visitor can act on it —
 * clearing the filters that produced nothing, for instance. The control is the screen's to choose,
 * so the state takes it rather than inventing one.
 */
describe('EmptyState', () => {
  it('says what is empty', () => {
    render(<EmptyState title="No events match those filters" />);

    expect(screen.getByText('No events match those filters')).toBeVisible();
  });

  it('says what to do next', () => {
    render(
      <EmptyState title="No events match those filters">
        Try widening the date range, or clearing a filter.
      </EmptyState>,
    );

    expect(screen.getByText('Try widening the date range, or clearing a filter.')).toBeVisible();
  });

  it('offers the control the screen gives it', async () => {
    const onClear = vi.fn();
    const user = userEvent.setup();
    render(
      <EmptyState
        title="No events match those filters"
        action={<Button onClick={onClear}>Clear filters</Button>}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));

    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('offers no control when the screen gives it none', () => {
    render(<EmptyState title="No events match those filters" />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
