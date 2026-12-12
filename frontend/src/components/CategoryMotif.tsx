import type { ReactElement } from 'react';

import { CATEGORY_TREATMENTS } from '../lib/categoryTreatments';
import type { CategoryMotifName } from '../lib/categoryTreatments';
import { cn } from '../lib/cn';
import type { EventCategory } from '../types/event';

/**
 * The four drawings (`specs/06`, "Category treatments").
 *
 * Each motif is drawn from the treatment's accent alone: the shapes inherit it as `currentColor` and
 * the tint is the same tone at a lower opacity, which is what keeps the four visibly related while
 * still telling them apart. Keying the map by the motif name a treatment states is what makes a
 * treatment naming a motif nothing draws a compile error.
 */
const MOTIFS: Record<CategoryMotifName, ReactElement> = {
  /* A stage from the floor: arcs of light radiating from the centre. */
  stage: (
    <>
      <circle cx="100" cy="112" r="80" fill="currentColor" opacity="0.12" />
      <circle cx="100" cy="112" r="52" fill="currentColor" opacity="0.2" />
      <circle cx="100" cy="112" r="26" fill="currentColor" opacity="0.38" />
    </>
  ),
  /* A podium: bars stepping up to the tallest. */
  podium: (
    <>
      <rect x="22" y="70" width="28" height="42" rx="6" fill="currentColor" opacity="0.2" />
      <rect x="62" y="48" width="28" height="64" rx="6" fill="currentColor" opacity="0.3" />
      <rect x="102" y="26" width="28" height="86" rx="6" fill="currentColor" opacity="0.42" />
      <rect x="142" y="58" width="28" height="54" rx="6" fill="currentColor" opacity="0.2" />
    </>
  ),
  /* A pitch: the halfway line and the centre circle. */
  pitch: (
    <>
      <rect
        x="14"
        y="20"
        width="172"
        height="80"
        rx="12"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        opacity="0.3"
      />
      <line
        x1="100"
        y1="20"
        x2="100"
        y2="100"
        stroke="currentColor"
        strokeWidth="4"
        opacity="0.3"
      />
      <circle cx="100" cy="60" r="18" fill="currentColor" opacity="0.38" />
    </>
  ),
  /* A curtain parting on a spotlight. */
  curtain: (
    <>
      <path d="M18 12 C22 52 34 88 56 104 L56 12 Z" fill="currentColor" opacity="0.34" />
      <path d="M182 12 C178 52 166 88 144 104 L144 12 Z" fill="currentColor" opacity="0.34" />
      <circle cx="100" cy="66" r="20" fill="currentColor" opacity="0.22" />
    </>
  ),
};

interface CategoryMotifProps {
  category: EventCategory;
  className?: string;
}

/**
 * The category artwork (`specs/06`, "Category treatments").
 *
 * It is a card's imagery rather than its information — the category is named in words beside it — so
 * the drawing is hidden from assistive technology and can never be focused. Nothing is fetched:
 * every shape comes from the treatment's own accent, so the bundle carries no image and cannot show
 * a broken one.
 */
export function CategoryMotif({ category, className }: CategoryMotifProps) {
  const treatment = CATEGORY_TREATMENTS[category];

  return (
    <svg
      viewBox="0 0 200 120"
      aria-hidden="true"
      focusable="false"
      className={cn('h-full w-full', treatment.accent, className)}
    >
      {MOTIFS[treatment.motif]}
    </svg>
  );
}
