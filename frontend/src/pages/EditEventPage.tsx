import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { EventForm } from '../components/EventForm';
import { LoadingState } from '../components/LoadingState';
import { Skeleton } from '../components/Skeleton';
import { useEventList } from '../hooks/useEventList';
import { useUpdateEvent } from '../hooks/useUpdateEvent';
import { cn } from '../lib/cn';
import { EDITABLE_FIELDS, initialValuesOf, updateBodyOf } from '../lib/eventForm';
import type { EventFormValues } from '../lib/eventForm';
import { failureMessage } from '../lib/formRefusal';
import { FOCUS_RING } from '../lib/focusRing';
import type { Event, EventCategory } from '../types/event';

/**
 * The edit event form (`specs/06-frontend-app.md`, "Admin screens" 2–3).
 *
 * It opens holding the event it edits rather than empty, which is this screen's own subject:
 * `specs/03` has no read for one event, so the event is the one the admin list this route was
 * reached from already holds, found by the id in the address — the administrator is carrying it
 * already when they arrive.
 *
 * The form itself is the shared one (`components/EventForm.tsx`), over the fields `specs/03` lets an
 * update replace. Capacity is deliberately absent from that set: seats move only through add seats
 * ("Admin screens" 2), so a form that carried the field would offer one the endpoint refuses.
 *
 * What the page adds is the write. The form hands over what it checked, and the page replaces the
 * event through `useUpdateEvent`, which refreshes the event lists — so a replacement that landed
 * hands the administrator back to them, where the change is visible ("Admin screens" 6), while a
 * refusal keeps the form open with the API's message and what the visitor typed left alone.
 */

/** The page's own title, and the control that sends the form. */
const PAGE_TITLE = 'Edit event';
const SAVE_ACTION = 'Save changes';

/** The list the form hands the administrator back to once the API has accepted the write. */
const LIST_PATH = '/admin/events';

/** What the page announces while the event is on its way, and what it says when it is not listed. */
const LOADING_LABEL = 'Loading the event';
const MISSING_TITLE = 'This event is no longer listed';
const MISSING_HINT = 'It may have started or been cancelled since the list was read.';
const BACK_TO_LIST = 'Back to admin events';

/** How a link that is not a control is drawn, as the admin list draws its own. */
const LINK_TREATMENT = cn('rounded-field text-primary hover:underline', FOCUS_RING);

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
 * It is the shared event form (`components/EventForm.tsx`) with the two things an edit adds: it
 * opens holding the event, and what it writes is that event's replacement — the fields `specs/03`
 * lets an update replace, and no capacity, which moves only through add seats.
 */
function EditEventForm({ event }: { event: Event }) {
  const navigate = useNavigate();
  const update = useUpdateEvent();

  /** The write an edit is, which the shared form hands what it checked. */
  function submit(values: EventFormValues, category: EventCategory): void {
    update.mutate(
      { eventId: event.id, body: updateBodyOf(values, category) },
      { onSuccess: () => void navigate(LIST_PATH, { replace: true }) },
    );
  }

  return (
    <EventForm
      fields={EDITABLE_FIELDS}
      initialValues={initialValuesOf(event)}
      submitLabel={SAVE_ACTION}
      write={{
        busy: update.isPending,
        error: update.error,
        reset: () => update.reset(),
        submit,
      }}
    />
  );
}
