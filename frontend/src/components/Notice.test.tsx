import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Notice } from './Notice';

/**
 * The shared notice's contract (`specs/06`, "Shared components" and "Feedback and states").
 *
 * The notice is where the app says whatever it has to say — a cleared session, a refused action, a
 * filter the API rejected — so a refusal is announced assertively and anything else politely, and a
 * dismiss control exists only when the screen asked for one.
 */
describe('Notice', () => {
  it('shows its message', () => {
    render(<Notice tone="info">Your session has ended. Please sign in again.</Notice>);

    expect(screen.getByText('Your session has ended. Please sign in again.')).toBeVisible();
  });

  it('announces an informational notice politely', () => {
    render(<Notice tone="info">Your session has ended. Please sign in again.</Notice>);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Your session has ended. Please sign in again.',
    );
  });

  it('announces a refusal assertively', () => {
    render(<Notice tone="danger">That event has already been cancelled.</Notice>);

    expect(screen.getByRole('alert')).toHaveTextContent('That event has already been cancelled.');
  });

  it('offers a dismiss control that reports being used', async () => {
    const onDismiss = vi.fn();
    const user = userEvent.setup();
    render(
      <Notice tone="info" onDismiss={onDismiss}>
        Your session has ended. Please sign in again.
      </Notice>,
    );

    await user.click(screen.getByRole('button', { name: 'Dismiss' }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('offers no dismiss control when none is given', () => {
    render(<Notice tone="info">Your session has ended. Please sign in again.</Notice>);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
