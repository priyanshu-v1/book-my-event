import type { ReactNode } from 'react';

import { cn } from '../lib/cn';
import { STATE_SURFACE } from '../lib/stateSurface';

interface EmptyStateProps {
  /** The sentence that says what is empty. */
  title: string;
  /** What the visitor can do next. */
  children?: ReactNode;
  /** The control that does it, where the screen can offer one — clearing the filters, for instance. */
  action?: ReactNode;
  className?: string;
}

/**
 * The empty state (`specs/06`, "Feedback and states").
 *
 * Zero matches is a state of its own rather than an error (`specs/04`), so a screen says what is
 * empty and what to do next instead of showing nothing. The control that acts on it belongs to the
 * screen that knows what would change the answer, which is why it is passed in rather than made
 * here.
 */
export function EmptyState({ title, children, action, className }: EmptyStateProps) {
  return (
    <div className={cn(STATE_SURFACE, className)}>
      <p className="text-heading font-semibold text-ink">{title}</p>
      {children ? <p className="mt-2 text-body text-ink-muted">{children}</p> : null}
      {action ? <div className="mt-6 flex justify-center">{action}</div> : null}
    </div>
  );
}
