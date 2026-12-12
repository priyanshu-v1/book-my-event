import type { ReactNode } from 'react';

interface LoadingStateProps {
  /** What is loading, said for a visitor who cannot see the placeholders. */
  label: string;
  /** The placeholder shapes, which are decoration and say nothing themselves. */
  children: ReactNode;
}

/**
 * The loading state (`specs/06`, "Feedback and states").
 *
 * A screen says what it is doing while it is not showing content, and a grid loads as placeholder
 * shapes rather than as a bare spinner over an empty page. The placeholders cannot announce
 * themselves, so the sentence lives here — one per screen, however many shapes the screen gives it
 * — and it is announced politely, because nothing is wrong and nothing was refused.
 */
export function LoadingState({ label, children }: LoadingStateProps) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
