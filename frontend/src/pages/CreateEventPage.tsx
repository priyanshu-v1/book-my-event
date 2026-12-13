import { useNavigate } from 'react-router-dom';

import { EventForm } from '../components/EventForm';
import { useCreateEvent } from '../hooks/useCreateEvent';
import { createBodyOf, EVENT_FORM_FIELDS } from '../lib/eventForm';
import type { EventFormValues } from '../lib/eventForm';
import type { EventCategory } from '../types/event';

/**
 * The create event form (`specs/06-frontend-app.md`, "Admin screens" 2–3).
 *
 * It is the shared event form (`components/EventForm.tsx`) over the field set `POST /api/events`
 * accepts, which is every field `specs/03` defines: the code, the name, the venue, the category, the
 * start moment, the price and the capacity an event opens with.
 *
 * What the page adds to that shape is the write. The form checks what the visitor typed and hands
 * over what it checked; the page reads it into the body `specs/03` reads — the instant the picked
 * moment names, and the two amounts as numbers rather than as the text of a control — and posts it
 * through `useCreateEvent`, which refreshes the event lists a new event belongs to. A create is
 * therefore confirmed by the list the form hands the administrator back to, where the new event is
 * visible once that refresh has landed ("Admin screens" 6).
 */

/** The page's own title, and the control that sends the form. */
const PAGE_TITLE = 'Create an event';
const CREATE_ACTION = 'Create event';

/** The list the form hands the administrator back to once the API has accepted the write. */
const LIST_PATH = '/admin/events';

export function CreateEventPage() {
  const navigate = useNavigate();
  const create = useCreateEvent();

  /** The write a create is, which the shared form hands what it checked. */
  function submit(values: EventFormValues, category: EventCategory): void {
    create.mutate(createBodyOf(values, category), {
      onSuccess: () => void navigate(LIST_PATH, { replace: true }),
    });
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-display font-semibold text-ink">{PAGE_TITLE}</h1>
      <EventForm
        fields={EVENT_FORM_FIELDS}
        submitLabel={CREATE_ACTION}
        write={{
          busy: create.isPending,
          error: create.error,
          reset: () => create.reset(),
          submit,
        }}
      />
    </div>
  );
}
