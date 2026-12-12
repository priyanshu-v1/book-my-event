import { cn } from '../lib/cn';
import { FILTER_BAR_ID } from '../lib/eventFilters';
import { FOCUS_RING } from '../lib/focusRing';

/**
 * The dashboard's opening band (`specs/06-frontend-app.md`, "The dark hero band").
 *
 * It is the only dark surface in the application — that is what makes it read as event night
 * rather than as a theme — and it carries the product's character: the name, one line about what
 * the visitor can do here, the entry point to search, and a motif drawn from the design tokens, so
 * the bundle fetches no image and cannot show a broken one. The entry point is the anchor to the
 * filter bar below, because searching is a field away rather than a screen of its own.
 *
 * The band sits inside the page's own column rather than across the viewport, because the shared
 * layout owns the content width; widening it would be a layout decision of its own.
 */
export function HeroBand() {
  return (
    <section className="overflow-hidden rounded-card bg-ink p-8 text-on-ink sm:p-12">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl">
          <h1 className="text-display font-semibold">Book My Event</h1>
          <p className="mt-3 text-body text-on-ink/80">
            Find what is on, book your tickets in a few taps, and keep every booking in one place.
          </p>
          <a
            href={`#${FILTER_BAR_ID}`}
            className={cn(
              'mt-6 inline-block rounded-field text-body font-medium text-primary',
              'hover:underline',
              FOCUS_RING,
            )}
          >
            Search events
          </a>
        </div>

        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 200 120"
          className="h-24 w-40 shrink-0 text-primary"
        >
          <circle cx="100" cy="60" r="56" fill="currentColor" opacity="0.3" />
          <circle cx="100" cy="60" r="34" fill="currentColor" opacity="0.55" />
          <circle cx="100" cy="60" r="14" fill="currentColor" opacity="0.9" />
          <path
            d="M14 112 L186 112"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.5"
          />
        </svg>
      </div>
    </section>
  );
}
