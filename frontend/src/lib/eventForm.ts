import type { Event, EventCategory, EventCreateBody, EventUpdateBody } from '../types/event';
import { instantOf, localMomentOf } from './dates';

/**
 * The event form's field set (`specs/03-events.md`, "Create" and "Update";
 * `specs/06-frontend-app.md`, "Admin screens" 2).
 *
 * Creating and editing are one form shape, so what a field *is* is stated once here: the fields an
 * event is written with, in the order a visitor meets them, and the body each endpoint reads them
 * into. The two screens differ only in which of the fields they render, what the form opens
 * holding, and the write it belongs to — while a field's label, the control it is drawn with and
 * the check the client makes on it are the form's own business, stated beside the component in
 * `components/EventForm.tsx`.
 *
 * This module is `.ts` rather than `.tsx` for the reason `lib/eventFilters.ts` is: a module that
 * exports a component may export nothing else (`react-refresh/only-export-components`).
 */

/** The fields an event is written with, in the order a visitor meets them (`specs/03`). */
export const EVENT_FORM_FIELDS = [
  'eventCode',
  'name',
  'venue',
  'category',
  'startsAt',
  'ticketPrice',
  'totalSeats',
] as const;

/** One field of the form, by the name `specs/03` reads it with. */
export type EventFormField = (typeof EVENT_FORM_FIELDS)[number];

/**
 * The fields an update replaces: the same set minus the capacity (`specs/03`, "Update").
 *
 * Capacity is deliberately absent from the edit form, because seats change only through add seats
 * (`specs/05`, "Adding seats") — a form that carried the field would offer one the endpoint refuses.
 * The list is read from the one above rather than written out, so the two stay in step.
 */
export const EDITABLE_FIELDS: readonly EventFormField[] = EVENT_FORM_FIELDS.filter(
  (field) => field !== 'totalSeats',
);

/**
 * What the form is holding, one string per field (`specs/06`, "Data layer" 6).
 *
 * Every value is held as a string because that is what a control holds — a start moment as the
 * control spells it, an amount as it was typed — and each is read into the spelling `specs/03`
 * accepts on the way out (`createBodyOf`, `updateBodyOf`).
 */
export type EventFormValues = Record<EventFormField, string>;

/** The form as a visitor finds it: nothing typed, so nothing to send. */
export const BLANK_EVENT_FORM: EventFormValues = {
  eventCode: '',
  name: '',
  venue: '',
  category: '',
  startsAt: '',
  ticketPrice: '',
  totalSeats: '',
};

/**
 * What the edit form opens holding: the event it edits, read into the fields a visitor would see.
 *
 * The start is the moment the event's instant names in the viewer's own zone (`lib/dates.ts`),
 * because that is what a `datetime-local` control holds, and the price is the amount the event
 * carries spelled out, because that is what a number field holds. Both are read back into the
 * spellings `specs/03` accepts when the form is sent, so saving an event the visitor did not touch
 * sends it back as it was. The capacity is not among them: an update does not replace it.
 */
export function initialValuesOf(event: Event): Partial<EventFormValues> {
  return {
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: localMomentOf(event.startsAt),
    ticketPrice: String(event.ticketPrice),
  };
}

/** The body `POST /api/events` reads, from what the visitor typed (`specs/03`, "Create"). */
export function createBodyOf(values: EventFormValues, category: EventCategory): EventCreateBody {
  return { ...updateBodyOf(values, category), totalSeats: Number(values.totalSeats) };
}

/**
 * The body `PUT /api/events/:id` reads, from what the visitor typed (`specs/03`, "Update").
 *
 * It is the create body minus the capacity — the relationship `types/event.ts` already states
 * between the two contracts — so an update can never carry a field the endpoint refuses.
 */
export function updateBodyOf(values: EventFormValues, category: EventCategory): EventUpdateBody {
  return {
    eventCode: values.eventCode,
    name: values.name,
    venue: values.venue,
    category,
    startsAt: instantOf(values.startsAt),
    ticketPrice: Number(values.ticketPrice),
  };
}
