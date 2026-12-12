import { useState } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Modal } from './Modal';

/**
 * The shared modal's contract (`specs/06`, "Shared components" and "Accessibility").
 *
 * The modal is the one overlay the SPA has — the booking form and every confirmation sit in it — so
 * its three accessibility promises are settled here once: it is named by its title, focus moves into
 * it when it opens, and Escape or its own control closes it and hands focus back to whatever opened
 * it. Nothing is written before the request is sent (`specs/06`, "Booking" 7), which is what lets a
 * case open and close it freely.
 */

/** A modal a case can really open, so focus has somewhere to come from and to return to. */
function ModalHost() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open booking
      </button>
      <Modal open={open} title="Book tickets" onClose={() => setOpen(false)}>
        <p>Choose how many tickets you need.</p>
      </Modal>
    </>
  );
}

describe('Modal', () => {
  it('renders nothing while it is closed', () => {
    render(
      <Modal open={false} title="Book tickets" onClose={vi.fn()}>
        <p>Choose how many tickets you need.</p>
      </Modal>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens as a modal dialog named by its title', () => {
    render(
      <Modal open title="Book tickets" onClose={vi.fn()}>
        <p>Choose how many tickets you need.</p>
      </Modal>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Book tickets' });

    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveTextContent('Choose how many tickets you need.');
  });

  it('moves focus into the dialog when it opens', () => {
    render(
      <Modal open title="Book tickets" onClose={vi.fn()}>
        <p>Choose how many tickets you need.</p>
      </Modal>,
    );

    expect(screen.getByRole('dialog', { name: 'Book tickets' })).toHaveFocus();
  });

  it('closes when Escape is pressed', async () => {
    const user = userEvent.setup();
    render(<ModalHost />);
    await user.click(screen.getByRole('button', { name: 'Open booking' }));

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes from its own control', async () => {
    const user = userEvent.setup();
    render(<ModalHost />);
    await user.click(screen.getByRole('button', { name: 'Open booking' }));

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('hands focus back to whatever opened it', async () => {
    const user = userEvent.setup();
    render(<ModalHost />);
    const opener = screen.getByRole('button', { name: 'Open booking' });
    await user.click(opener);

    await user.keyboard('{Escape}');

    expect(opener).toHaveFocus();
  });
});
