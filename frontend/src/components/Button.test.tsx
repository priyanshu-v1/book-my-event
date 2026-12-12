import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Button } from './Button';

/**
 * The shared button's contract (`specs/06`, "Shared components").
 *
 * Its states are settled here once, so a screen composes the control instead of deciding again what
 * a disabled or a working action looks like. A case asserts what a visitor can do with the button —
 * read its label, press it, or find it refusing a second press while it works — and no case asserts
 * a class name: appearance belongs to the theme, and the production build is what proves it compiled.
 */
describe('Button', () => {
  it('shows its label as the button name', () => {
    render(<Button>Book tickets</Button>);

    expect(screen.getByRole('button', { name: 'Book tickets' })).toBeVisible();
  });

  it('calls onClick when pressed', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<Button onClick={onClick}>Book tickets</Button>);

    await user.click(screen.getByRole('button', { name: 'Book tickets' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('is a plain button by default, so it cannot submit a form by accident', () => {
    const { unmount } = render(<Button>Save event</Button>);

    expect(screen.getByRole('button', { name: 'Save event' })).toHaveAttribute('type', 'button');

    unmount();
    render(<Button type="submit">Save event</Button>);

    expect(screen.getByRole('button', { name: 'Save event' })).toHaveAttribute('type', 'submit');
  });

  it('does not act while it is disabled', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(
      <Button disabled onClick={onClick}>
        Book tickets
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Book tickets' });

    await user.click(button);

    expect(button).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('keeps its label and refuses a second press while it is busy', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(
      <Button busy onClick={onClick}>
        Book tickets
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Book tickets' });

    await user.click(button);

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('offers every variant as a button that still acts', async () => {
    const user = userEvent.setup();
    const variants = ['primary', 'secondary', 'ghost', 'destructive'] as const;

    for (const variant of variants) {
      const onClick = vi.fn();
      const { unmount } = render(
        <Button variant={variant} onClick={onClick}>
          Book tickets
        </Button>,
      );

      await user.click(screen.getByRole('button', { name: 'Book tickets' }));

      expect(onClick, variant).toHaveBeenCalledTimes(1);

      unmount();
    }
  });
});
