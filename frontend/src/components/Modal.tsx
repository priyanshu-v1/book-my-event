import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';

import { cn } from '../lib/cn';
import { Button } from './Button';

interface ModalProps {
  open: boolean;
  /** The dialog's accessible name, and the heading it renders. */
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}

/**
 * The shared modal (`specs/06`, "Shared components" and "Accessibility").
 *
 * It is the one overlay the SPA has — the booking form and every confirmation sit in it — so its
 * three accessibility promises are settled here: it is named by its title, focus moves into it when
 * it opens, and Escape or its own control closes it and hands focus back to whatever opened it.
 * Nothing is written before the request is sent, which is what lets a screen open and close it
 * freely.
 */
export function Modal({ open, title, onClose, children, className }: ModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    openerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus();

    return () => {
      openerRef.current?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          'max-h-full w-full max-w-lg overflow-y-auto',
          'rounded-overlay bg-surface p-6 shadow-overlay',
          'focus:outline-none',
          className,
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-heading font-semibold text-ink">
            {title}
          </h2>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}
