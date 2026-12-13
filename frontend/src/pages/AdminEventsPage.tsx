import type { UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { Modal } from '../components/Modal';
import { Notice } from '../components/Notice';
import { Skeleton } from '../components/Skeleton';
import { TextInput } from '../components/TextInput';
import { useAddSeats } from '../hooks/useAddSeats';
import { useCancelEvent } from '../hooks/useCancelEvent';
import { useEventList } from '../hooks/useEventList';
import { cn } from '../lib/cn';
import { checkSeatCount } from '../lib/formChecks';
import { refusalOf, UNEXPECTED_FAILURE } from '../lib/formRefusal';
import { FOCUS_RING } from '../lib/focusRing';
import type { Event, EventStatus } from '../types/event';

/**
 * The admin event list (`specs/06-frontend-app.md`, "Screens and routes" and "Admin screens").
 *
 * It is where an administrator manages events, and it reads the one list the app already has — the
 * active events `specs/03` gives every signed-in visitor, which the dashboard reads too — so no
 * admin-only read has to be specified. Each entry states the event's code, its seat counters and
 * its status, and carries the three actions an event has: the way to its edit form, the top-up that
 * raises its capacity, and the cancellation that ends it.
 *
 * Two of those actions are not quiet writes, so both ask before they act and neither writes anything
 * until it is given. Cancelling an event cancels the confirmed bookings it had sold (`specs/03`,
 * "Cancel" 3; `specs/05`, the cascade), so its confirmation names the event and says so. Adding
 * seats is the one path a capacity moves, so its dialog asks for a whole number of at least one and
 * states the capacity the answer would produce — the event's capacity plus the top-up, never the
 * seats left plus it, because what is raised is the capacity.
 *
 * What each write refreshes is the write's own doing (`useCancelEvent`, `useAddSeats`), so what the
 * administrator sees change here is the API's answer read again rather than a number this screen
 * adjusted: a cancellation takes the event out of the list, and a top-up raises the counters the
 * entry states.
 */

/** The page's own title, which is also what the header's navigation calls this screen. */
const PAGE_TITLE = 'Admin events';

/** The control that leads to the create form, and the one an entry carries to its edit form. */
const CREATE_LINK = 'Create event';
const CREATE_PATH = '/admin/events/new';
const EDIT_LINK = 'Edit';

/** The two actions an entry carries, each of which opens a dialog of its own. */
const ADD_SEATS = 'Add seats';
const CANCEL_ACTION = 'Cancel event';

/** What the page announces while the events are on their way, and what it says when there are none. */
const LOADING_LABEL = 'Loading events';
const EMPTY_TITLE = 'No events to manage';
const EMPTY_HINT = 'Events you publish will appear here.';

/** The field the add-seats dialog asks for, and the name the request spells it with. */
const SEATS_FIELD = 'Seats';
const SEATS_NAME = 'seats';

/** One status as a reader reads it, and the tone it is painted in beside those words. */
const STATUS_WORDS: Record<EventStatus, string> = {
  ACTIVE: 'Active',
  CANCELLED: 'Cancelled',
};

const STATUS_TONES: Record<EventStatus, 'success' | 'cancelled'> = {
  ACTIVE: 'success',
  CANCELLED: 'cancelled',
};

/** How many placeholder entries stand in for the list while it is on its way. */
const PLACEHOLDER_COUNT = 3;

/** How a link that is not a control is drawn, so the create entry and the edit entry read alike. */
const LINK_TREATMENT = cn('rounded-field text-primary hover:underline', FOCUS_RING);

/** What an entry reports, so the page can open the dialog the press was for. */
interface EventActions {
  onCancel: (event: Event) => void;
  onAddSeats: (event: Event) => void;
}

export function AdminEventsPage() {
  const events = useEventList();
  const [cancelling, setCancelling] = useState<Event | null>(null);
  const [toppingUp, setToppingUp] = useState<Event | null>(null);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-display font-semibold text-ink">{PAGE_TITLE}</h1>
        <Link to={CREATE_PATH} className={LINK_TREATMENT}>
          {CREATE_LINK}
        </Link>
      </div>
      {listOf(events, { onCancel: setCancelling, onAddSeats: setToppingUp })}
      {cancelling ? <CancelEvent event={cancelling} onClose={() => setCancelling(null)} /> : null}
      {toppingUp ? <AddSeats event={toppingUp} onClose={() => setToppingUp(null)} /> : null}
    </div>
  );
}

/**
 * The list in its four states (`specs/06`, "Feedback and states"): the placeholder entries while the
 * answer is on its way, the API's own message with a retry when it could not be read, the empty
 * state when there is nothing to manage, and the events themselves.
 *
 * Both dialogs are rendered by the page rather than inside an entry, so a dialog is never part of
 * the entry it was opened from — which is what lets a case read one entry's own words while a
 * confirmation for it is open.
 */
function listOf(events: UseQueryResult<Event[]>, actions: EventActions): ReactNode {
  if (events.isPending) {
    return (
      <LoadingState label={LOADING_LABEL}>
        <EventPlaceholders />
      </LoadingState>
    );
  }

  if (events.error) {
    return (
      <ErrorState message={failureMessage(events.error)} onRetry={() => void events.refetch()} />
    );
  }

  const listed = events.data ?? [];

  if (listed.length === 0) {
    return <EmptyState title={EMPTY_TITLE}>{EMPTY_HINT}</EmptyState>;
  }

  return (
    <ul className="flex flex-col gap-4">
      {listed.map((event) => (
        <li key={event.id}>
          <EventEntry event={event} actions={actions} />
        </li>
      ))}
    </ul>
  );
}

/** A read names no field, so nothing a read fails with is marked on a control. */
const NO_FIELDS: readonly string[] = [];

/** One event, as the entry an administrator reads (`specs/06`, "Admin screens" 1). */
function EventEntry({ event, actions }: { event: Event; actions: EventActions }) {
  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-heading font-semibold text-ink">{event.name}</h2>
          <p className="text-small text-ink-muted">{event.eventCode}</p>
          <p className="text-small text-ink-muted">{seatsLine(event)}</p>
        </div>
        <Badge tone={STATUS_TONES[event.status]}>{STATUS_WORDS[event.status]}</Badge>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Link to={`/admin/events/${event.id}/edit`} className={LINK_TREATMENT}>
          {EDIT_LINK}
        </Link>
        <Button variant="secondary" onClick={() => actions.onAddSeats(event)}>
          {ADD_SEATS}
        </Button>
        <Button variant="destructive" onClick={() => actions.onCancel(event)}>
          {CANCEL_ACTION}
        </Button>
      </div>
    </Card>
  );
}

/**
 * The confirmation a cancellation is asked for (`specs/06`, "Admin screens" 5).
 *
 * Cancelling an event is not a quiet write — the confirmed bookings it had sold are cancelled with
 * it (`specs/05`, the cascade) — so the dialog names the event and says so, and nothing is written
 * until the visitor confirms it: closing it, with its own control or with Escape, leaves the event
 * exactly as it was. Confirming writes the one cancellation of the event it names, and the dialog
 * then closes, because what the list shows afterwards comes from the list the write refreshed.
 */
function CancelEvent({ event, onClose }: { event: Event; onClose: () => void }) {
  const cancel = useCancelEvent();

  return (
    <Modal open title={`Cancel ${event.name}?`} onClose={onClose}>
      <p className="text-body text-ink-soft">
        This cancels the confirmed bookings this event has sold, and the seats are not returned.
      </p>
      {cancel.error ? (
        <Notice tone="danger" className="mt-4">
          {failureMessage(cancel.error)}
        </Notice>
      ) : null}
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          Keep event
        </Button>
        <Button
          variant="destructive"
          busy={cancel.isPending}
          onClick={() => cancel.mutate(event.id, { onSuccess: () => onClose() })}
        >
          {CANCEL_ACTION}
        </Button>
      </div>
    </Modal>
  );
}

/** What the add-seats dialog is holding, and the only field a refusal about it may mark. */
interface SeatTopUp {
  seats: string;
}

/** The fields that dialog has a place to show a message on, and the only ones a refusal may name. */
const REFUSABLE_FIELDS: readonly (keyof SeatTopUp)[] = ['seats'];

/**
 * The add-seats dialog (`specs/06`, "Admin screens" 4).
 *
 * A capacity moves only here, so the dialog asks for a whole number of at least one and states the
 * capacity the answer would produce — the event's capacity plus the top-up, which is what the API
 * raises. The count is checked for shape, while the API stays what refuses a capacity its column
 * could not hold: that refusal is a 400 whose `details` name `seats`, so it is marked on the field
 * rather than shown as the dialog's own message.
 */
function AddSeats({ event, onClose }: { event: Event; onClose: () => void }) {
  const [typed, setTyped] = useState('');
  const addSeats = useAddSeats();
  const refused = addSeats.error ? refusalOf(addSeats.error, REFUSABLE_FIELDS) : null;
  const refusedCount = refused?.fields.seats ?? checkSeatCount(typed);

  /** Typing again is a fresh attempt, so a refusal about the count being changed goes. */
  function onCount(changed: string): void {
    setTyped(changed);
    addSeats.reset();
  }

  function onSubmit(submitted: FormEvent<HTMLFormElement>): void {
    submitted.preventDefault();

    if (refusedCount !== undefined) {
      return;
    }

    addSeats.mutate({ eventId: event.id, seats: Number(typed) }, { onSuccess: () => onClose() });
  }

  return (
    <Modal open title={`Add seats to ${event.name}`} onClose={onClose}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {refused?.message ? <Notice tone="danger">{refused.message}</Notice> : null}
        <TextInput
          label={SEATS_FIELD}
          name={SEATS_NAME}
          type="number"
          min={1}
          step={1}
          value={typed}
          onChange={(changed) => onCount(changed.target.value)}
          message={refusedCount}
          tone={refusedCount ? 'error' : 'hint'}
        />
        {refusedCount ? null : (
          <p className="text-body text-ink-soft">
            {`Capacity: ${event.totalSeats + Number(typed)}`}
          </p>
        )}
        <div className="mt-2 flex justify-end">
          <Button type="submit" busy={addSeats.isPending}>
            {ADD_SEATS}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** The placeholder entries the list loads as, shaped like the entries the events will fill. */
function EventPlaceholders() {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: PLACEHOLDER_COUNT }, (_, position) => (
        <Card key={position} className="flex flex-col gap-3 p-5">
          <Skeleton className="h-5 w-2/5" />
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-4 w-1/3" />
        </Card>
      ))}
    </div>
  );
}

/** The seats an event's own counters state, in the words the entry reads them in. */
function seatsLine(event: Event): string {
  return `${event.seatsAvailable} of ${event.totalSeats} seats available`;
}

/** What a failure says where the screen has no field to mark. */
function failureMessage(error: unknown): string {
  return refusalOf(error, NO_FIELDS).message ?? UNEXPECTED_FAILURE;
}
