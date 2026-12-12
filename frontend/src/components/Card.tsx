import type { HTMLAttributes } from 'react';

import { cn } from '../lib/cn';

/**
 * The shared card (`specs/06`, "Shared components").
 *
 * Presentational only: it states the resting surface — the raised tone, the hairline border, the card
 * radius and the lower of the two elevations — and holds whatever a screen puts in it. What a
 * particular card means (sold out, already started) is the screen's to say.
 */
export function Card({ className, children, ...card }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-card border border-line bg-surface shadow-card', className)}
      {...card}
    >
      {children}
    </div>
  );
}
