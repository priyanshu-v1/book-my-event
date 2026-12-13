import type { UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { ApiError } from '../api/client';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import type { FieldTone } from '../components/Field';
import { LoadingState } from '../components/LoadingState';
import { Notice } from '../components/Notice';
import { Select } from '../components/Select';
import { Skeleton } from '../components/Skeleton';
import { TextInput } from '../components/TextInput';
import { useEventList } from '../hooks/useEventList';
import { useUpdateEvent } from '../hooks/useUpdateEvent';
import { CATEGORY_LABELS } from '../lib/categoryTreatments';
import { cn } from '../lib/cn';
import { instantOf, localMomentOf } from '../lib/dates';
import {
  checkEventCode,
  checkEventName,
  checkStartsAt,
  checkTicketPrice,
  checkVenue,
} from '../lib/formChecks';
import { refusalOf, UNEXPECTED_FAILURE } from '../lib/formRefusal';
import type { FieldErrors, Refusal } from '../lib/formRefusal';
import { useFormValues } from '../lib/formValues';
import { FOCUS_RING } from '../lib/focusRing';
import { EVENT_CATEGORIES } from '../types/event';
import type { Event, EventCategory, EventUpdateBody } from '../types/event';

/**
 * The edit event form (`specs/06-frontend-app.md`, "Admin screens" 2–3).
 *
 * It replaces the fields `specs/03` lets an update replace, and it opens holding the event it edits
 * rather than empty — which is this screen's own subject, because `specs/03` has no read for one
 * event: the event is the one the admin list this route is reached from already holds, found by the
 * id in the address, so the administrator is carrying it already when they arrive.
 *
 * Capacity is deliberately absent: seats move only through add seats ("Admin screens" 2), so a form
 * that carried one would offer a field the endpoint refuses. Everything else is the create form's
 * field set, and the same two rules hold — the client checks what was typed and nothing else, and a
 * refusal is shown where the API put it, with a duplicate event code marked against the code field
 * because that refusal arrives with no `details`. Each screen states those rules for itself until
 * the phase's Refactor gives the two forms one shared shape.
 *
 * A successful replacement refreshes the event lists (`useUpdateEvent`) and hands the administrator
 * back to them, where the change is visible ("Admin screens" 6); a refusal keeps the form open, with
 * the API's message and what the visitor typed left alone.
 */

/** The page's own title, and the control that sends the form. */
const PAGE_TITLE = 'Edit event';
const SAVE_ACTION = 'Save changes';

/** The list the form hands the administrator back to once the API has accepted the write. */
const LIST_PATH = '/admin/events';

/** The fields the form is made of, by the label a visitor reads. */
const CODE_FIELD = 'Event code';
const NAME_FIELD = 'Name';
const VENUE_FIELD = 'Venue';
const CATEGORY_FIELD = 'Category';
const START_FIELD = 'Starts at';
const PRICE_FIELD = 'Ticket price';

/** The category field's blank choice, what it reads as, and what the field says while it is blank. */
const BLANK_CATEGORY = '';
const CHOOSE_A_CATEGORY = 'Choose a category';
const PICK_A_CATEGORY = 'Pick a category.';

/** What the page announces while the event is on its way, and what it says when it is not listed. */
const LOADING_LABEL = 'Loading the event';
const MISSING_TITLE = 'This event is no longer listed';
const MISSING_HINT = 'It may have started or been cancelled since the list was read.';
const BACK_TO_LIST = 'Back to admin events';

/** How a link that is not a control is drawn, as the admin list draws its own. */
const LINK_TREATMENT = cn('rounded-field text-primary hover:underline', FOCUS_RING);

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
}

/** The fields this form has a place to show a message on, and the only ones a refusal may name. */
const REFUSABLE_FIELDS: readonly (keyof EventFormValues)[] = [
  'eventCode',
  'name',
  'venue',
  'category',
  'startsAt',
  'ticketPrice',
];

/** What one field is wired with: what it holds, what it reports, and the message it is showing. */
interface EventFieldProps {
  name: keyof EventFormValues;
  value: string;
  onChange: (changed: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  message: string | undefined;
  tone: FieldTone;
}

export function EditEventPage() {
  const { id } = useParams();
  const events = useEventList();
  const event = events.data?.find((listed) => listed.id === id) ?? null;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-display font-semibold text-ink">{PAGE_TITLE}</h1>
      {contentOf(events, event)}
    </div>
  );
}

/**
 * What the page shows once it knows what the list answered (`specs/06`, "Feedback and states"): the
 * placeholder shapes while that answer is on its way, the API's own message with a retry when the
 * list could not be read, and — for an id the list does not hold, the one thing an address can ask
 * for that this screen has nothing to edit — a way back to the list.
 *
 * The form is rendered only once the event is known, and that is deliberate: it opens holding the
 * event it edits, so it is built from the event rather than filled in after the fact.
 */
function contentOf(events: UseQueryResult<Event[]>, event: Event | null): ReactNode {
  if (events.isPending) {
    return (
      <LoadingState label={LOADING_LABEL}>
        <Card className="mt-6 flex flex-col gap-3 p-6">
          <Skeleton className="h-5 w-2/5" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-4 w-1/4" />
        </Card>
      </LoadingState>
    );
  }

  if (events.error) {
    return (
      <ErrorState
        className="mt-6"
        message={failureMessage(events.error)}
        onRetry={() => void events.refetch()}
      />
    );
  }

  if (event === null) {
    return (
      <EmptyState
        className="mt-6"
        title={MISSING_TITLE}
        action={
          <Link to={LIST_PATH} className={LINK_TREATMENT}>
            {BACK_TO_LIST}
          </Link>
        }
      >
        {MISSING_HINT}
      </EmptyState>
    );
  }

  return <EditEventForm event={event} />;
}

/**
 * The form itself, built once the event it edits is known.
 *
 * It is a form of its own rather than a shared one: the create screen's field set minus the
 * capacity, holding an event instead of nothing, and stating its own checks and its own reading of
 * a refusal. The phase's Refactor is what gives the two forms one shape, so nothing here is shared
 * with the other screen yet.
 */
function EditEventForm({ event }: { event: Event }) {
  const navigate = useNavigate();
  const { values, change } = useFormValues<EventFormValues>(initialValuesOf(event));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<keyof EventFormValues>>({});
  const update = useUpdateEvent();
  const refused = update.error ? refusalForForm(update.error) : null;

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
    update.reset();

    const category = categoryOf(values.category);
    const refusedFields = fieldRefusalsOf(values, category);

    // The category's own check is in `refusedFields`; naming the value again is what tells the
    // compiler it is one of the four rather than the blank choice.
    if (hasRefusals(refusedFields) || category === undefined) {
      setFieldErrors(refusedFields);
      return;
    }

    setFieldErrors({});
    update.mutate(
      { eventId: event.id, body: bodyOf(values, category) },
      { onSuccess: () => void navigate(LIST_PATH, { replace: true }) },
    );
  }

  return (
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
        <Button type="submit" busy={update.isPending} className="mt-2">
          {SAVE_ACTION}
        </Button>
      </form>
    </Card>
  );
}

/**
 * What the form opens holding: the event it edits, read into the fields a visitor would see.
 *
 * The start is the moment the event's instant names in the viewer's own zone (`lib/dates.ts`),
 * because that is what a `datetime-local` control holds, and the price is the amount the event
 * carries as a number spelled out, because that is what a number field holds. Both are read back
 * into the spellings `specs/03` accepts when the form is sent (`bodyOf`), so saving an event the
 * visitor did not touch sends it back as it was.
 */
function initialValuesOf(event: Event): EventFormValues {
  return {
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: localMomentOf(event.startsAt),
    ticketPrice: String(event.ticketPrice),
  };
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
  };
}

/** Whether any field has something to say, so a form with nothing to report is a form to send. */
function hasRefusals(refused: FieldErrors<keyof EventFormValues>): boolean {
  return Object.values(refused).some((message) => message !== undefined);
}

/** The body `PUT /api/events/:id` reads, from what the visitor typed (`specs/03`, "Update"). */
function bodyOf(values: EventFormValues, category: EventCategory): EventUpdateBody {
  return {
    eventCode: values.eventCode,
    name: values.name,
    venue: values.venue,
    category,
    startsAt: instantOf(values.startsAt),
    ticketPrice: Number(values.ticketPrice),
  };
}

/**
 * How this form reads a failure (`specs/06`, "Feedback and states").
 *
 * A `details` entry is marked on the field it names, and a refusal that names none is the form's own
 * message — which is where a refusal about the event itself lands, such as `EVENT_CANCELLED` for an
 * event cancelled while the form was open. The duplicate event code is the one refusal this form
 * cannot anticipate: it arrives as `EVENT_CODE_TAKEN` with no `details` at all, so it is marked
 * against the code field rather than shown as a general failure.
 */
function refusalForForm(error: unknown): Refusal<keyof EventFormValues> {
  if (error instanceof ApiError && error.code === 'EVENT_CODE_TAKEN') {
    return { fields: { eventCode: error.message }, message: null };
  }

  return refusalOf(error, REFUSABLE_FIELDS);
}

/** What a failure says where the screen has no field to mark. */
function failureMessage(error: unknown): string {
  return refusalOf(error, NO_FIELDS).message ?? UNEXPECTED_FAILURE;
}

/** A read names no field, so nothing a read fails with is marked on a control. */
const NO_FIELDS: readonly string[] = [];
