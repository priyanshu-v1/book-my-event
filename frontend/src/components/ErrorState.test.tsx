import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ErrorState } from './ErrorState';

/** The message the client reports a request that never reached the API with (`src/api/client.ts`). */
const UNREACHABLE = 'We could not reach the server. Please try again.';

/**
 * The error state (`specs/06`, "Feedback and states").
 *
 * A failure is shown as the message that reported it — the API's own, or the one the client reports
 * when a request never reached the API, which wears the same shape — together with a retry, so a
 * screen that could not load says so instead of sitting on a skeleton that never resolves.
 */
describe('ErrorState', () => {
  it('shows the message that reported the failure', () => {
    render(<ErrorState message="Something went wrong on our side." onRetry={vi.fn()} />);

    expect(screen.getByText('Something went wrong on our side.')).toBeVisible();
  });

  it('announces the failure it is showing', () => {
    render(<ErrorState message={UNREACHABLE} onRetry={vi.fn()} />);

    expect(screen.getByRole('alert')).toHaveTextContent(UNREACHABLE);
  });

  it('offers a retry, which asks for the content again', async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();
    render(<ErrorState message="Something went wrong on our side." onRetry={onRetry} />);

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
