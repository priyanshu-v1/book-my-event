import type { HTMLAttributes } from 'react';

import { cn } from '../lib/cn';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'cancelled';

/** Each tone's tint and its text colour, stated once. */
const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-field text-ink-soft',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  cancelled: 'bg-cancelled-soft text-cancelled',
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

/**
 * The shared badge (`specs/06`, "Colour roles" and "Accessibility").
 *
 * A status is never signalled by colour alone, so the badge always renders the words it is given and
 * the tone only decides how they are painted.
 */
export function Badge({ tone = 'neutral', className, children, ...badge }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-field px-2 py-0.5 text-small font-medium',
        TONES[tone],
        className,
      )}
      {...badge}
    >
      {children}
    </span>
  );
}
