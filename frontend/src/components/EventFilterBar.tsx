import type { ChangeEvent } from 'react';

import { CATEGORY_LABELS } from '../lib/categoryTreatments';
import { FILTER_BAR_ID, FILTER_FIELD_LABELS } from '../lib/eventFilters';
import type { FilterValues } from '../lib/eventFilters';
import type { FieldErrors } from '../lib/formRefusal';
import { EVENT_CATEGORIES, EVENT_SEARCH_PARAMETERS } from '../types/event';
import type { EventSearchParameter } from '../types/event';
import { Card } from './Card';
import type { FieldTone } from './Field';
import { Select } from './Select';
import { TextInput } from './TextInput';

/** The blank choice of the category field: no category is being filtered on. */
const ANY_CATEGORY = '';

/** How a field is asked: as a fragment, as a calendar day, as an amount, or as one category. */
type FieldKind = 'text' | 'day' | 'amount' | 'category';

/**
 * How each field is asked, one entry per parameter of `specs/04-event-search.md`.
 *
 * The field set itself — the parameters, the blank value of each, and the label each one carries —
 * is stated once in `lib/eventFilters.ts`; this is the other half, and it is the bar's own decision:
 * a field is a fragment, a calendar day, an amount or the choice of one category. The seven are
 * rendered from here rather than each written out as a block of its own, so the bar holds the field
 * set once. Keying the map by `EventSearchParameter` makes a parameter without an entry a compile
 * error rather than a field asked as the wrong control.
 */
const FIELD_KINDS: Record<EventSearchParameter, FieldKind> = {
  name: 'text',
  venue: 'text',
  category: 'category',
  dateFrom: 'day',
  dateTo: 'day',
  minPrice: 'amount',
  maxPrice: 'amount',
};

interface EventFilterBarProps {
  /** What the visitor has typed, one string per field. */
  values: FilterValues;
  /** What a field reports when the visitor changes it. */
  onChange: (field: EventSearchParameter, value: string) => void;
  /** What a refused search named, so the field it named is the one that shows the message. */
  errors: FieldErrors<EventSearchParameter>;
}

/**
 * The filter bar (`specs/06-frontend-app.md`, "Dashboard and search" and "Layout and navigation").
 *
 * It is the search of `specs/04`: a name fragment, a venue fragment, a category, a date range and a
 * price range, one field per parameter of the endpoint. A field left empty is no filter rather than
 * an empty one, so emptying the bar returns the page to the plain list, and a filter the API refuses
 * is shown against the field it named — the reversed-range rules name the bound that closes the
 * range, which is where the visitor has to change something.
 *
 * The values, the refusal and the read they describe belong to the page; the bar itself decides only
 * how a field is asked — its type, its options and the states it can be in — while the fields
 * themselves, and the label each one carries, are stated once in `lib/eventFilters.ts`. That
 * decision is stated once here too, in `FIELD_KINDS`, and every field is rendered from it rather
 * than written out as a block of its own.
 */
export function EventFilterBar({ values, onChange, errors }: EventFilterBarProps) {
  return (
    <section id={FILTER_BAR_ID} aria-label="Filter events">
      <Card className="p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {EVENT_SEARCH_PARAMETERS.map((parameter) => (
            <FilterField
              key={parameter}
              parameter={parameter}
              value={values[parameter]}
              message={errors[parameter]}
              onChange={onChange}
            />
          ))}
        </div>
      </Card>
    </section>
  );
}

/** One field: the parameter it filters on, what the visitor has in it, and what a refusal said. */
interface FilterFieldProps {
  parameter: EventSearchParameter;
  value: string;
  message: string | undefined;
  onChange: (field: EventSearchParameter, value: string) => void;
}

/**
 * One field of the bar, asked the way its kind says.
 *
 * Every field is wired alike — its label, what it holds, the message about it, and the one way a
 * keystroke reaches the page — so a field states only what makes it the field it is: the kind its
 * parameter is asked with, and the choices a category offers. The kind comes from `FIELD_KINDS`, so
 * which control a field is rendered as is decided in one place rather than in seven blocks.
 */
function FilterField({ parameter, value, message, onChange }: FilterFieldProps) {
  const field = {
    label: FILTER_FIELD_LABELS[parameter],
    value,
    message,
    tone: toneOf(message),
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      onChange(parameter, event.target.value),
  };

  switch (FIELD_KINDS[parameter]) {
    case 'category':
      return (
        <Select {...field}>
          <option value={ANY_CATEGORY}>Any category</option>
          {EVENT_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {CATEGORY_LABELS[category]}
            </option>
          ))}
        </Select>
      );

    case 'day':
      return <TextInput {...field} type="date" />;

    case 'amount':
      return <TextInput {...field} inputMode="decimal" />;

    default:
      return <TextInput {...field} />;
  }
}

/** The tone a field's own message is shown in: the API's refusal marks the field, a hint does not. */
function toneOf(message: string | undefined): FieldTone {
  return message ? 'error' : 'hint';
}
