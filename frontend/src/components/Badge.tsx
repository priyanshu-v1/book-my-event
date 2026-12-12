import type { HTMLAttributes } from 'react';

import { CATEGORY_TREATMENTS } from '../lib/categoryTreatments';
import { cn } from '../lib/cn';
import type { EventCategory } from '../types/event';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'cancelled';

/** Each tone's tint and its text colour, stated once. */
const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-field text-ink-soft',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  cancelled: 'bg-cancelled-soft text-cancelled',
};

/**
 * How a badge is painted (`specs/06`, "Colour roles"): a status role, or the treatment of the
 * category it names. The two are mutually exclusive, so a badge is given a tone or a category, and
 * never both.
 */
type BadgePaint =
  { tone?: BadgeTone; category?: never } | { tone?: never; category: EventCategory };

type BadgeProps = HTMLAttributes<HTMLSpanElement> & BadgePaint;

/**
 * The shared badge (`specs/06`, "Colour roles" and "Accessibility").
 *
 * A status is never signalled by colour alone, so the badge always renders the words it is given and
 * what it is given decides only how they are painted: a status role, or the treatment of the category
 * it is named for. A category's tint and accent come from the one map every treatment is described
 * in (`lib/categoryTreatments.ts`), so a category badge is painted from no second palette.
 */
export function Badge({ tone = 'neutral', category, className, children, ...badge }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-field px-2 py-0.5 text-small font-medium',
        paintOf(tone, category),
        className,
      )}
      {...badge}
    >
      {children}
    </span>
  );
}

/**
 * The paint a badge carries: the category's treatment, or the status role's own tint and text
 * colour.
 */
function paintOf(tone: BadgeTone, category: EventCategory | undefined): string {
  if (category) {
    const { soft, accent } = CATEGORY_TREATMENTS[category];

    return cn(soft, accent);
  }

  return TONES[tone];
}
