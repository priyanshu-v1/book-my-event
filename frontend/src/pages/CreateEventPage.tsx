import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import { ApiError } from '../api/client';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import type { FieldTone } from '../components/Field';
import { Notice } from '../components/Notice';
import { Select } from '../components/Select';
import { TextInput } from '../components/TextInput';
import { useCreateEvent } from '../hooks/useCreateEvent';
import { CATEGORY_LABELS } from '../lib/categoryTreatments';
import { instantOf } from '../lib/dates';
import {
  checkCapacity,
  checkEventCode,
  checkEventName,
  checkStartsAt,
  checkTicketPrice,
  checkVenue,
} from '../lib/formChecks';
import { refusalOf } from '../lib/formRefusal';
import type { FieldErrors, Refusal } from '../lib/formRefusal';
import { useFormValues } from '../lib/formValues';
import { EVENT_CATEGORIES } from '../types/event';
import type { EventCategory, EventCreateBody } from '../types/event';

/**
 * The create event form (`specs/06-frontend-app.md`, "Admin screens" 2–3).
 *
 * It is the form `specs/03` defines, over the field set that endpoint accepts: the code, the name,
 * the venue, the category, the start moment, the price and the capacity an event opens with. What
 * the visitor typed is checked for shape before anything is sent, so a field left empty or an amount
 * that is not above zero is answered on the spot rather than by a round trip, while everything about
 * the world stays the API's: a start date already past is sent rather than refused, because nothing
 * forbids it (`specs/03`, rule 2).
 *
 * What the form sends is the contract `specs/03` reads — the instant the picked moment names, and
 * the two amounts as numbers rather than as the text of a control — and the write itself belongs to
 * `useCreateEvent`, which refreshes the event lists a new event belongs to. A create is therefore
 * confirmed by the list the form hands the administrator back to, where the new event is visible
 * once that refresh has landed ("Admin screens" 6).
 *
 * The duplicate event code is the one refusal this form cannot anticipate: it arrives with no
 * `details` at all, so it is marked against the code field rather than shown as a general failure,
 * and the rest of the form is kept. The edit screen states its own rules, because each is a form of
 * its own until the phase's Refactor gives them one shared shape.
 */

/** The page's own title, and the control that sends the form. */
const PAGE_TITLE = 'Create an event';
const CREATE_ACTION = 'Create event';

/** The list the form hands the administrator back to once the API has accepted the write. */
const LIST_PATH = '/admin/events';

/** The fields the form is made of, by the label a visitor reads. */
const CODE_FIELD = 'Event code';
const NAME_FIELD = 'Name';
const VENUE_FIELD = 'Venue';
const CATEGORY_FIELD = 'Category';
const START_FIELD = 'Starts at';
const PRICE_FIELD = 'Ticket price';
const CAPACITY_FIELD = 'Capacity';

/** The category field's blank choice, what it reads as, and what the field says while it is blank. */
const BLANK_CATEGORY = '';
const CHOOSE_A_CATEGORY = 'Choose a category';
const PICK_A_CATEGORY = 'Pick a category.';

/**
 * What the form is holding, one string per field (`specs/06`, "Data layer" 6).
 *
 * Every value is held as a string because that is what a control holds — a start moment as the
 * control spells it, an amount as it was typed — and each is read into the spelling `specs/03`
 * accepts on the way out (`bodyOf`).
 */
interface EventFormValues {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: string;
  totalSeats: string;
}

/** The form as a visitor finds it: nothing typed, so nothing to send. */
const BLANK_EVENT: EventFormValues = {
  eventCode: '',
  name: '',
  venue: '',
  category: BLANK_CATEGORY,
  startsAt: '',
  ticketPrice: '',
  totalSeats: '',
};

/** The fields this form has a place to show a message on, and the only ones a refusal may name. */
const REFUSABLE_FIELDS: readonly (keyof EventFormValues)[] = [
  'eventCode',
  'name',
  'venue',
  'category',
  'startsAt',
  'ticketPrice',
  'totalSeats',
];

/** What one field is wired with: what it holds, what it reports, and the message it is showing. */
interface EventFieldProps {
  name: keyof EventFormValues;
  value: string;
  onChange: (changed: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  message: string | undefined;
  tone: FieldTone;
}

export function CreateEventPage() {
  const navigate = useNavigate();
  const { values, change } = useFormValues<EventFormValues>(BLANK_EVENT);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<keyof EventFormValues>>({});
  const create = useCreateEvent();
  const refused = create.error ? refusalForForm(create.error) : null;

  /** What one field has to say: the API's refusal where it named that field, else this form's check. */
  function messageOf(field: keyof EventFormValues): string | undefined {
    return refused?.fields[field] ?? fieldErrors[field];
  }

  /** One field's wiring, so every field states itself the same way. */
  function fieldProps(field: keyof EventFormValues): EventFieldProps {
    const message = messageOf(field);

    return {
      name: field,
      value: values[field],
      onChange: (changed) => change(field, changed.target.value),
      message,
      tone: message ? 'error' : 'hint',
    };
  }

  function onSubmit(submitted: FormEvent<HTMLFormElement>): void {
    submitted.preventDefault();
    create.reset();

    const category = categoryOf(values.category);
    const refusedFields = fieldRefusalsOf(values, category);

    // The category's own check is in `refusedFields`; naming the value again is what tells the
    // compiler it is one of the four rather than the blank choice.
    if (hasRefusals(refusedFields) || category === undefined) {
      setFieldErrors(refusedFields);
      return;
    }

    setFieldErrors({});
    create.mutate(bodyOf(values, category), {
      onSuccess: () => void navigate(LIST_PATH, { replace: true }),
    });
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-display font-semibold text-ink">{PAGE_TITLE}</h1>
      <Card className="mt-6 p-6">
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          {refused?.message ? <Notice tone="danger">{refused.message}</Notice> : null}
          <TextInput label={CODE_FIELD} {...fieldProps('eventCode')} />
          <TextInput label={NAME_FIELD} {...fieldProps('name')} />
          <TextInput label={VENUE_FIELD} {...fieldProps('venue')} />
          <Select label={CATEGORY_FIELD} {...fieldProps('category')}>
            <option value={BLANK_CATEGORY}>{CHOOSE_A_CATEGORY}</option>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_LABELS[category]}
              </option>
            ))}
          </Select>
          <TextInput label={START_FIELD} type="datetime-local" {...fieldProps('startsAt')} />
          <TextInput
            label={PRICE_FIELD}
            type="number"
            min={0.01}
            step={0.01}
            {...fieldProps('ticketPrice')}
          />
          <TextInput
            label={CAPACITY_FIELD}
            type="number"
            min={1}
            step={1}
            {...fieldProps('totalSeats')}
          />
          <Button type="submit" busy={create.isPending} className="mt-2">
            {CREATE_ACTION}
          </Button>
        </form>
      </Card>
    </div>
  );
}

/** The category the visitor picked, or nothing while the field still holds its blank choice. */
function categoryOf(picked: string): EventCategory | undefined {
  return EVENT_CATEGORIES.find((category) => category === picked);
}

/**
 * What this form's own checks say about every field, one message each where there is something to
 * say (`specs/06`, "Business rules" 2).
 *
 * The category is read from the value the visitor picked rather than checked as text: a category is
 * one of four exact words, and the field offers nothing else, so "not one of them" and "not picked
 * yet" are the same answer to the visitor.
 */
function fieldRefusalsOf(
  values: EventFormValues,
  category: EventCategory | undefined,
): FieldErrors<keyof EventFormValues> {
  return {
    eventCode: checkEventCode(values.eventCode),
    name: checkEventName(values.name),
    venue: checkVenue(values.venue),
    category: category === undefined ? PICK_A_CATEGORY : undefined,
    startsAt: checkStartsAt(values.startsAt),
    ticketPrice: checkTicketPrice(values.ticketPrice),
    totalSeats: checkCapacity(values.totalSeats),
  };
}

/** Whether any field has something to say, so a form with nothing to report is a form to send. */
function hasRefusals(refused: FieldErrors<keyof EventFormValues>): boolean {
  return Object.values(refused).some((message) => message !== undefined);
}

/** The body `POST /api/events` reads, from what the visitor typed (`specs/03`, "Create"). */
function bodyOf(values: EventFormValues, category: EventCategory): EventCreateBody {
  return {
    eventCode: values.eventCode,
    name: values.name,
    venue: values.venue,
    category,
    startsAt: instantOf(values.startsAt),
    ticketPrice: Number(values.ticketPrice),
    totalSeats: Number(values.totalSeats),
  };
}

/**
 * How this form reads a failure (`specs/06`, "Feedback and states").
 *
 * A `details` entry is marked on the field it names, and a refusal that names none is the form's own
 * message — except for the one refusal this form cannot anticipate ("Admin screens" 3): a code
 * another event already holds arrives as `EVENT_CODE_TAKEN` with no `details` at all, so it is
 * marked against the code field rather than shown as a general failure. Everything else the API
 * says is shown exactly as it arrived.
 */
function refusalForForm(error: unknown): Refusal<keyof EventFormValues> {
  if (error instanceof ApiError && error.code === 'EVENT_CODE_TAKEN') {
    return { fields: { eventCode: error.message }, message: null };
  }

  return refusalOf(error, REFUSABLE_FIELDS);
}
