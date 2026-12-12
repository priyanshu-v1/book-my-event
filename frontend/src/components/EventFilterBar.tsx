import { CATEGORY_LABELS } from '../lib/categoryTreatments';
import { FILTER_BAR_ID, FILTER_FIELD_LABELS } from '../lib/eventFilters';
import type { FilterValues } from '../lib/eventFilters';
import type { FieldErrors } from '../lib/formRefusal';
import { EVENT_CATEGORIES } from '../types/event';
import type { EventSearchParameter } from '../types/event';
import { Card } from './Card';
import type { FieldTone } from './Field';
import { Select } from './Select';
import { TextInput } from './TextInput';

/** The blank choice of the category field: no category is being filtered on. */
const ANY_CATEGORY = '';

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
 * themselves, and the label each one carries, are stated once in `lib/eventFilters.ts`.
 */
export function EventFilterBar({ values, onChange, errors }: EventFilterBarProps) {
  return (
    <section id={FILTER_BAR_ID} aria-label="Filter events">
      <Card className="p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TextInput
            label={FILTER_FIELD_LABELS.name}
            value={values.name}
            onChange={(event) => onChange('name', event.target.value)}
            message={errors.name}
            tone={toneOf(errors.name)}
          />
          <TextInput
            label={FILTER_FIELD_LABELS.venue}
            value={values.venue}
            onChange={(event) => onChange('venue', event.target.value)}
            message={errors.venue}
            tone={toneOf(errors.venue)}
          />
          <Select
            label={FILTER_FIELD_LABELS.category}
            value={values.category}
            onChange={(event) => onChange('category', event.target.value)}
            message={errors.category}
            tone={toneOf(errors.category)}
          >
            <option value={ANY_CATEGORY}>Any category</option>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_LABELS[category]}
              </option>
            ))}
          </Select>
          <TextInput
            label={FILTER_FIELD_LABELS.dateFrom}
            type="date"
            value={values.dateFrom}
            onChange={(event) => onChange('dateFrom', event.target.value)}
            message={errors.dateFrom}
            tone={toneOf(errors.dateFrom)}
          />
          <TextInput
            label={FILTER_FIELD_LABELS.dateTo}
            type="date"
            value={values.dateTo}
            onChange={(event) => onChange('dateTo', event.target.value)}
            message={errors.dateTo}
            tone={toneOf(errors.dateTo)}
          />
          <TextInput
            label={FILTER_FIELD_LABELS.minPrice}
            inputMode="decimal"
            value={values.minPrice}
            onChange={(event) => onChange('minPrice', event.target.value)}
            message={errors.minPrice}
            tone={toneOf(errors.minPrice)}
          />
          <TextInput
            label={FILTER_FIELD_LABELS.maxPrice}
            inputMode="decimal"
            value={values.maxPrice}
            onChange={(event) => onChange('maxPrice', event.target.value)}
            message={errors.maxPrice}
            tone={toneOf(errors.maxPrice)}
          />
        </div>
      </Card>
    </section>
  );
}

/** The tone a field's own message is shown in: the API's refusal marks the field, a hint does not. */
function toneOf(message: string | undefined): FieldTone {
  return message ? 'error' : 'hint';
}
