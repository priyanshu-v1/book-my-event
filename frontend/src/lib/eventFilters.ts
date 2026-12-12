import { EVENT_CATEGORIES, EVENT_SEARCH_PARAMETERS } from '../types/event';
import type { EventCategory, EventSearchFilters, EventSearchParameter } from '../types/event';
import { CATEGORY_LABELS } from './categoryTreatments';
import { endOfLocalDay, startOfLocalDay } from './dates';

/**
 * The filter bar's field set (`specs/06-frontend-app.md`, "Dashboard and search" 1 and 2).
 *
 * One field per parameter of `specs/04-event-search.md`, so a field maps onto one filter one-to-one
 * and the refusal the API sends names the field it is about. This module is where the fields are
 * held — what each is called, and how each is written: as the value the endpoint reads, and as the
 * words a reader reads it in. The bar renders them, and the page reads the list they describe. It
 * sits in `src/lib/` rather than beside the bar because a `.tsx` module that exports a component may
 * export nothing else (`react-refresh/only-export-components`), the reason `fieldControl.ts` and
 * `formValues.ts` are here too.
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
 * The label each field carries (`specs/06-frontend-app.md`, "Dashboard and search" 2).
 *
 * A visitor reads these words beside a control, and the filtered empty state names that filter by
 * them too: a label and the value the visitor supplied are the two halves of the sentence that
 * explains why a search matched nothing, so they are stated once here rather than in the bar and
 * again in the state. Keying the map by `EventSearchParameter` makes a field without a label a
 * compile error rather than a blank word.
 */
export const FILTER_FIELD_LABELS: Record<EventSearchParameter, string> = {
  name: 'Name',
  venue: 'Venue',
  category: 'Category',
  dateFrom: 'From date',
  dateTo: 'To date',
  minPrice: 'Min price',
  maxPrice: 'Max price',
};

/**
 * The parameters the visitor has supplied something for, in the order the endpoint reads them.
 *
 * A field left empty is no filter rather than an empty one, which is what returns the page to the
 * plain list: the request a search is asked with and the filters the empty state names it by are
 * both read from this one answer, so which fields are in play is decided in one place.
 */
export function suppliedParametersOf(values: FilterValues): EventSearchParameter[] {
  return EVENT_SEARCH_PARAMETERS.filter((parameter) => values[parameter] !== '');
}

/**
 * The filters a search is asked with: one parameter per field the visitor supplied, each in the
 * spelling the endpoint reads. A field left empty is left out rather than sent empty — which is what
 * returns the page to the plain list — and the two days become the instants the endpoint bounds
 * `startsAt` with.
 */
export function filtersOf(values: FilterValues): EventSearchFilters {
  const filters: EventSearchFilters = {};

  for (const parameter of suppliedParametersOf(values)) {
    filters[parameter] = endpointValueOf(parameter, values[parameter]);
  }

  return filters;
}

/**
 * The filters the visitor supplied, each named the way a reader reads it: the label its field
 * carries, then the value the visitor gave (`specs/06`, "Dashboard and search" 7).
 *
 * The value is the one the visitor supplied rather than the one the request carries: a date is the
 * calendar day the control spells, which is the day they picked, and a price is exactly as it was
 * typed. A field left empty is not named at all, so the sentence answers why the list is empty
 * rather than reciting the form.
 */
export function namedFiltersOf(values: FilterValues): string[] {
  return suppliedParametersOf(values).map((parameter) => {
    const label = FILTER_FIELD_LABELS[parameter];
    const value = displayValueOf(parameter, values[parameter]);

    return `${label}: ${value}`;
  });
}

/**
 * One supplied parameter in the spelling the endpoint reads.
 *
 * A date field carries the calendar day the visitor picked while the endpoint reads an instant, so
 * the two date fields are converted on the way out; every other field is sent as it was typed,
 * because a value the API refuses is answered against the field it came from rather than corrected
 * here.
 */
function endpointValueOf(parameter: EventSearchParameter, typed: string): string {
  if (parameter === 'dateFrom') {
    return startOfLocalDay(typed);
  }

  if (parameter === 'dateTo') {
    return endOfLocalDay(typed);
  }

  return typed;
}

/**
 * One supplied value the way a reader reads it, which is how the empty state names that filter.
 *
 * The API answers a category in capitals (`specs/01-data-model.md`), which is not how it is read, so
 * it is the one value written differently here; every other value is written exactly as it was
 * supplied. A category that is not one of the four is written as it stands rather than dressed up,
 * because nothing in this app offers one.
 */
function displayValueOf(parameter: EventSearchParameter, supplied: string): string {
  return parameter === 'category' && isCategory(supplied) ? CATEGORY_LABELS[supplied] : supplied;
}

/** Whether a value is one of the four categories the API answers with. */
function isCategory(value: string): value is EventCategory {
  return EVENT_CATEGORIES.some((category) => category === value);
}
