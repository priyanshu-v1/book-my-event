import type { HTMLAttributes } from 'react';

import { cn } from '../lib/cn';

/**
 * The loading placeholder (`specs/06`, "Shared components" and "Feedback and states").
 *
 * It stands in for content that is on its way and says nothing itself, so it is decoration: it is
 * hidden from assistive technology, and announcing what is loading belongs to the state that holds
 * it (`LoadingState`). A screen shapes it with a height and a width, which is why it is one block
 * rather than a card-shaped component of its own.
 */
export function Skeleton({ className, ...skeleton }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-field bg-field', className)}
      {...skeleton}
    />
  );
}
