import { EVENT_SEARCH_PARAMETERS } from '../types/event';
import type { EventSearchFilters, EventSearchParameter } from '../types/event';
import { endOfLocalDay, startOfLocalDay } from './dates';

/**
 * The filter bar's field set (`specs/06-frontend-app.md`, "Dashboard and search" 1 and 2).
 *
 * One field per parameter of `specs/04-event-search.md`, so a field maps onto one filter one-to-one
 * and the refusal the API sends names the field it is about. This module is where the fields are held
 * and where each one becomes the value the endpoint reads; the bar renders them, and the page reads
 * the list they describe. It sits in `src/lib/` rather than beside the bar because a `.tsx` module
 * that exports a component may export nothing else (`react-refresh/only-export-components`), the
 * reason `fieldControl.ts` and `formValues.ts` are here too.
 */

/** Where the filter bar sits on the page, so the hero band's entry point to search can reach it. */
export const FILTER_BAR_ID = 'filter-events';

/**
 * What the bar is holding: one string per parameter, empty while the visitor has not supplied it.
 *
 * Every value is held as a string because that is what a field holds — a day as the calendar day it
 * spells, an amount as it was typed — and each is read into the value the endpoint expects on the
 * way out (`filtersOf`).
 */
export type FilterValues = Record<EventSearchParameter, string>;

/** The bar as a visitor finds it: nothing supplied, so the screen reads the plain upcoming list. */
export const BLANK_FILTERS: FilterValues = {
  name: '',
  venue: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minPrice: '',
  maxPrice: '',
};

/**
 * The filters a search is asked with: one parameter per field the visitor supplied, each in the
 * spelling the endpoint reads. A field left empty is left out rather than sent empty — which is what
 * returns the page to the plain list — and the two days become the instants the endpoint bounds
 * `startsAt` with.
 */
export function filtersOf(values: FilterValues): EventSearchFilters {
  const filters: EventSearchFilters = {};

  for (const parameter of EVENT_SEARCH_PARAMETERS) {
    const supplied = suppliedValueOf(parameter, values[parameter]);

    if (supplied !== null) {
      filters[parameter] = supplied;
    }
  }

  return filters;
}

/**
 * What one parameter is asked with, or null while the visitor has not supplied it.
 *
 * A date field carries the calendar day the visitor picked while the endpoint reads an instant, so
 * the two date fields are converted on the way out; every other field is sent as it was typed,
 * because a value the API refuses is answered against the field it came from rather than corrected
 * here.
 */
function suppliedValueOf(parameter: EventSearchParameter, typed: string): string | null {
  if (typed === '') {
    return null;
  }

  if (parameter === 'dateFrom') {
    return startOfLocalDay(typed);
  }

  if (parameter === 'dateTo') {
    return endOfLocalDay(typed);
  }

  return typed;
}
