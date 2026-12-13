import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';

import { ApiError } from '../api/client';
import { CATEGORY_LABELS } from '../lib/categoryTreatments';
import { BLANK_EVENT_FORM } from '../lib/eventForm';
import type { EventFormField, EventFormValues } from '../lib/eventForm';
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
import type { EventCategory } from '../types/event';
import { Button } from './Button';
import { Card } from './Card';
import type { FieldTone } from './Field';
import { Notice } from './Notice';
import { Select } from './Select';
import { TextInput } from './TextInput';

/** The category field's blank choice, what it reads as, and what the field says while it is blank. */
const BLANK_CATEGORY = '';
const CHOOSE_A_CATEGORY = 'Choose a category';
const PICK_A_CATEGORY = 'Pick a category.';

/** How a field is drawn: as a fragment, the choice of a category, a moment, an amount, a count. */
type FieldKind = 'text' | 'category' | 'datetime' | 'amount' | 'count';

/** How one field is drawn, and what the form says about it before the API is asked. */
interface FieldSpec {
  /** The label a visitor reads beside the control. */
  label: string;
  /** The control the field is drawn with. */
  kind: FieldKind;
  /** What this form says about the value, or nothing while there is nothing to say. */
  check: (values: EventFormValues) => string | undefined;
}

/**
 * Every field an event form can carry, described once (`specs/03-events.md`).
 *
 * A field states what makes it that field: the label a visitor reads, the control it is drawn with,
 * and the check the client makes on what was typed — and nothing about the world, which stays the
 * API's (`specs/06`, business rule 2). The form renders itself from here, so a field is described in
 * one place rather than in a block of its own, while which fields are rendered at all is the page's
 * answer (`lib/eventForm.ts` names the create form's seven and the edit form's six). Keying the map
 * by `EventFormField` makes a field without an entry a compile error rather than an unrendered one.
 */
const FIELD_SPECS: Record<EventFormField, FieldSpec> = {
  eventCode: {
    label: 'Event code',
    kind: 'text',
    check: (values) => checkEventCode(values.eventCode),
  },
  name: {
    label: 'Name',
    kind: 'text',
    check: (values) => checkEventName(values.name),
  },
  venue: {
    label: 'Venue',
    kind: 'text',
    check: (values) => checkVenue(values.venue),
  },
  category: {
    label: 'Category',
    kind: 'category',
    // The category is read from the value the visitor picked rather than checked as text: a category
    // is one of four exact words and the field offers nothing else, so "not one of them" and "not
    // picked yet" are one answer to the visitor.
    check: (values) => (categoryOf(values.category) === undefined ? PICK_A_CATEGORY : undefined),
  },
  startsAt: {
    label: 'Starts at',
    kind: 'datetime',
    check: (values) => checkStartsAt(values.startsAt),
  },
  ticketPrice: {
    label: 'Ticket price',
    kind: 'amount',
    check: (values) => checkTicketPrice(values.ticketPrice),
  },
  totalSeats: {
    label: 'Capacity',
    kind: 'count',
    check: (values) => checkCapacity(values.totalSeats),
  },
};

/**
 * What the page's write is doing, so the form can show it and start a fresh attempt from it.
 *
 * The write itself belongs to the page — a create posts an event and an edit replaces one, and each
 * refreshes what its own endpoint moved — so the form is told what it needs to show and asked to
 * send what it checked.
 */
export interface EventFormWrite {
  /** Whether the write is in flight, so the control that started it shows it is working. */
  busy: boolean;
  /** What it failed with, read here so the refusal lands on the field it names. */
  error: unknown;
  /** Clears that failure, so pressing submit again starts from a clean form. */
  reset: () => void;
  /** Writes what the form checked, once every one of its own checks has passed. */
  submit: (values: EventFormValues, category: EventCategory) => void;
}

/** What a page hands the shared form (`specs/06-frontend-app.md`, "Admin screens" 2). */
export interface EventFormProps {
  /** The fields this form renders, in the order a visitor meets them. */
  fields: readonly EventFormField[];
  /** What the form opens holding, on top of the blank form an event is created from. */
  initialValues?: Partial<EventFormValues>;
  /** The words on the control that sends the form. */
  submitLabel: string;
  /** The write this form belongs to. */
  write: EventFormWrite;
}

/**
 * The event form (`specs/06-frontend-app.md`, "Admin screens" 2–3 and "Feedback and states").
 *
 * It is the one form shape the create screen and the edit screen are made of: the field set
 * `specs/03` defines, rendered from `FIELD_SPECS` in the order the page gives, over the checks the
 * client may make — what the visitor typed, and nothing about the world, so a start date already
 * past is sent rather than refused (`specs/03`, rule 2). Which fields are rendered, what the form
 * opens holding and the write it belongs to are the page's answers, so the two screens differ only
 * in those: the create form carries the capacity an event opens with, and the edit form does not,
 * since seats move only through add seats.
 *
 * A refusal is shown where the API put it: a `details` entry against the field it names, and a
 * refusal that names none as the form's own message — except for the one refusal this form cannot
 * anticipate ("Admin screens" 3), a code another event already holds, which arrives as
 * `EVENT_CODE_TAKEN` with no `details` at all and is therefore marked against the code field rather
 * than shown as a general failure. The rest of the form is kept either way, so a refusal costs the
 * visitor only the correction.
 */
export function EventForm({ fields, initialValues, submitLabel, write }: EventFormProps) {
  const { values, change } = useFormValues<EventFormValues>({
    ...BLANK_EVENT_FORM,
    ...initialValues,
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<EventFormField>>({});
  const refused = write.error ? refusalForEventForm(write.error, fields) : null;

  /** What one field has to say: the API's refusal where it named that field, else this form's check. */
  function messageOf(field: EventFormField): string | undefined {
    return refused?.fields[field] ?? fieldErrors[field];
  }

  function onSubmit(submitted: FormEvent<HTMLFormElement>): void {
    submitted.preventDefault();
    // A press is a fresh attempt, so the write's last refusal goes before anything is checked.
    write.reset();

    const category = categoryOf(values.category);
    const refusedFields = fieldRefusalsOf(values, fields);

    // The category's own check is in `refusedFields`; naming the value again is what tells the
    // compiler it is one of the four rather than the blank choice.
    if (hasRefusals(refusedFields) || category === undefined) {
      setFieldErrors(refusedFields);
      return;
    }

    setFieldErrors({});
    write.submit(values, category);
  }

  return (
    <Card className="mt-6 p-6">
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {refused?.message ? <Notice tone="danger">{refused.message}</Notice> : null}
        {fields.map((field) => (
          <FieldControl
            key={field}
            field={field}
            value={values[field]}
            message={messageOf(field)}
            onChange={(changed) => change(field, changed.target.value)}
          />
        ))}
        <Button type="submit" busy={write.busy} className="mt-2">
          {submitLabel}
        </Button>
      </form>
    </Card>
  );
}

/** What one field is wired with: what it holds, what it reports, and the message it is showing. */
interface FieldControlProps {
  field: EventFormField;
  value: string;
  message: string | undefined;
  onChange: (changed: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

/**
 * One field of the form, drawn the way its kind says.
 *
 * Every field is wired alike — its label, what it holds, the message about it, and the one way a
 * keystroke reaches the form — so a field states only what makes it the field it is: the kind its
 * entry in `FIELD_SPECS` names, and the choices a category offers. Which control a field is drawn as
 * is therefore decided in one place rather than in a block per field.
 */
function FieldControl({ field, value, message, onChange }: FieldControlProps) {
  const { label, kind } = FIELD_SPECS[field];
  const control = { label, name: field, value, message, tone: toneOf(message), onChange };

  switch (kind) {
    case 'category':
      return (
        <Select {...control}>
          <option value={BLANK_CATEGORY}>{CHOOSE_A_CATEGORY}</option>
          {EVENT_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {CATEGORY_LABELS[category]}
            </option>
          ))}
        </Select>
      );

    case 'datetime':
      return <TextInput {...control} type="datetime-local" />;

    case 'amount':
      return <TextInput {...control} type="number" min={0.01} step={0.01} />;

    case 'count':
      return <TextInput {...control} type="number" min={1} step={1} />;

    default:
      return <TextInput {...control} />;
  }
}

/** The category the visitor picked, or nothing while the field still holds its blank choice. */
function categoryOf(picked: string): EventCategory | undefined {
  return EVENT_CATEGORIES.find((category) => category === picked);
}

/**
 * What this form's own checks say about the fields it renders, one message each where there is
 * something to say (`specs/06`, "Business rules" 2).
 *
 * Only the fields the page asked for are checked, so a field a form does not carry cannot refuse the
 * form it is not part of.
 */
function fieldRefusalsOf(
  values: EventFormValues,
  fields: readonly EventFormField[],
): FieldErrors<EventFormField> {
  const refused: FieldErrors<EventFormField> = {};

  for (const field of fields) {
    const message = FIELD_SPECS[field].check(values);

    if (message !== undefined) {
      refused[field] = message;
    }
  }

  return refused;
}

/** Whether any field has something to say, so a form with nothing to report is a form to send. */
function hasRefusals(refused: FieldErrors<EventFormField>): boolean {
  return Object.keys(refused).length > 0;
}

/**
 * How this form reads a failure (`specs/06`, "Feedback and states").
 *
 * A `details` entry is marked on the field it names, and a refusal that names none is the form's own
 * message — which is where a refusal about the event itself lands, such as `EVENT_CANCELLED` for an
 * event cancelled while the form was open. The duplicate event code is the one refusal this form
 * cannot anticipate ("Admin screens" 3): it arrives as `EVENT_CODE_TAKEN` with no `details` at all,
 * so it is marked against the code field rather than shown as a general failure.
 */
function refusalForEventForm(
  error: unknown,
  fields: readonly EventFormField[],
): Refusal<EventFormField> {
  if (error instanceof ApiError && error.code === 'EVENT_CODE_TAKEN') {
    return { fields: { eventCode: error.message }, message: null };
  }

  return refusalOf(error, fields);
}

/** The tone a field's own message is shown in: a refusal marks the field, a hint does not. */
function toneOf(message: string | undefined): FieldTone {
  return message ? 'error' : 'hint';
}
