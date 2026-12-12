import type { UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';
import type { ReactNode } from 'react';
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
import { useCancelBooking } from '../hooks/useCancelBooking';
import { useMyBookings } from '../hooks/useMyBookings';
import { cn } from '../lib/cn';
import { formatEventStart } from '../lib/dates';
import { hasStarted } from '../lib/eventTime';
import { FOCUS_RING } from '../lib/focusRing';
import { refusalOf, UNEXPECTED_FAILURE } from '../lib/formRefusal';
import { formatMoney } from '../lib/money';
import type { Booking, BookingStatus } from '../types/booking';

/** The page's own title, which is also what the header's navigation calls this screen. */
const PAGE_TITLE = 'My bookings';

/** What the page announces while the caller's bookings are on their way. */
const LOADING_LABEL = 'Loading your bookings';

/** What it says when nothing has been booked, and the way back to the events. */
const EMPTY_TITLE = 'No bookings yet';
const EMPTY_HINT = 'Events you book will appear here.';
const BROWSE_EVENTS = 'Browse events';

/** The cancel action's words: on the entry, and again on the confirmation it opens. */
const CANCEL_ACTION = 'Cancel booking';

/** How many placeholder entries stand in for the list while it is on its way. */
const PLACEHOLDER_COUNT = 3;

/** One status as a reader reads it; keyed by the contract's own two states. */
const STATUS_WORDS: Record<BookingStatus, string> = {
  CONFIRMED: 'Confirmed',
  CANCELLED: 'Cancelled',
};

/** The tone each status is painted in, always beside those words rather than instead of them. */
const STATUS_TONES: Record<BookingStatus, 'success' | 'cancelled'> = {
  CONFIRMED: 'success',
  CANCELLED: 'cancelled',
};

/**
 * A read names no field, so nothing a read fails with is marked on a control.
 *
 * `refusalOf` is what reads a failure into what a screen shows — the API's own message here, since
 * there is no form to mark — so this page reads a failure the same way every other screen does
 * rather than reaching for the error's own fields.
 */
const NO_FIELDS: readonly string[] = [];

/**
 * My Bookings (`specs/06-frontend-app.md`, "My Bookings" and "Feedback and states").
 *
 * It shows the caller's own bookings — the read that answers about nobody but the owner of the token
 * that asked — in the order the API returns them, which is most recently booked first: that order is
 * part of the contract, so the page renders what it was given and never re-sorts it. Every entry
 * states the booking's own record beside the event it is for, a cancelled booking stays listed as
 * cancelled rather than disappearing, and having booked nothing is an empty state pointing back at
 * the dashboard rather than a blank page.
 *
 * The cancel action belongs to an entry, and only while cancelling is still possible — the booking is
 * `CONFIRMED` and its event has not started, read at the boundary the API refuses at
 * (`lib/eventTime.ts`) — and it acts only once the visitor has confirmed it. Confirming writes one
 * cancellation, and what the page shows afterwards is the API's answer: the list is re-read from the
 * key the write refreshed, so the entry states the status the API set, and the event lists the client
 * was holding are refreshed too, because the seats that came back are shown on a card rather than
 * here.
 *
 * While the read is on its way the page shows the placeholder entries under one announcement
 * instead of the list, and the title arrives with the answer: nothing stands over a page that has
 * nothing to show yet, and the heading is what a reader — or a suite — reads the two states apart by.
 */
export function BookingsPage() {
  const bookings = useMyBookings();
  const [cancelling, setCancelling] = useState<Booking | null>(null);

  if (bookings.isPending) {
    return (
      <LoadingState label={LOADING_LABEL}>
        <BookingPlaceholders />
      </LoadingState>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-display font-semibold text-ink">{PAGE_TITLE}</h1>
      {listOf(bookings, setCancelling)}
      {cancelling ? (
        <CancelBooking booking={cancelling} onClose={() => setCancelling(null)} />
      ) : null}
    </div>
  );
}

/**
 * The list in its three settled states (`specs/06`, "Feedback and states"): the API's own message
 * with a retry when the read failed, the empty state when nothing has been booked, and the bookings
 * themselves. The state before any of them is known belongs to the page, because it is the whole
 * page rather than this region: while the read is on its way there is no list to be in a state of.
 */
function listOf(
  bookings: UseQueryResult<Booking[]>,
  onCancel: (booking: Booking) => void,
): ReactNode {
  if (bookings.error) {
    return (
      <ErrorState
        message={failureMessage(bookings.error)}
        onRetry={() => void bookings.refetch()}
      />
    );
  }

  const listed = bookings.data ?? [];

  if (listed.length === 0) {
    return (
      <EmptyState
        title={EMPTY_TITLE}
        action={
          <Link to="/" className={cn('rounded-field text-primary hover:underline', FOCUS_RING)}>
            {BROWSE_EVENTS}
          </Link>
        }
      >
        {EMPTY_HINT}
      </EmptyState>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {listed.map((booking) => (
        <li key={booking.id}>
          <BookingEntry booking={booking} onCancel={onCancel} />
        </li>
      ))}
    </ul>
  );
}

interface BookingEntryProps {
  booking: Booking;
  /** What a press of the entry's cancel action reports, so the page can ask about it. */
  onCancel: (booking: Booking) => void;
}

/**
 * One booking, as the entry a visitor reads (`specs/06`, "My Bookings" 2).
 *
 * The event it is for comes from the summary the booking carries, and both moments are written the
 * way the app writes an instant — in the viewer's own zone, never as the wire format — because the
 * entry states an instant for a reader rather than for a machine.
 */
function BookingEntry({ booking, onCancel }: BookingEntryProps) {
  const { event, status } = booking;

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-heading font-semibold text-ink">{event.name}</h2>
          <p className="text-small text-ink-muted">{event.venue}</p>
          <p className="text-small text-ink-muted">{formatEventStart(event.startsAt)}</p>
        </div>
        <Badge tone={STATUS_TONES[status]}>{STATUS_WORDS[status]}</Badge>
      </div>
      <div className="flex flex-wrap gap-x-8 gap-y-2">
        <BookingFact label="Tickets" value={ticketsWord(booking.tickets)} />
        <BookingFact label="Total" value={formatMoney(booking.totalPrice)} />
        <BookingFact label="Booked" value={formatEventStart(booking.bookedAt)} />
      </div>
      {cancellable(booking) ? (
        <div className="flex justify-end">
          <Button variant="destructive" onClick={() => onCancel(booking)}>
            {CANCEL_ACTION}
          </Button>
        </div>
      ) : null}
    </Card>
  );
}

/**
 * One stated fact about a booking: what it is called, and what it says.
 *
 * The two are one sentence rather than a label beside a value, because that is how it is read — and
 * it is one element, so a case states the fact without pinning how the words inside it are arranged.
 */
function BookingFact({ label, value }: { label: string; value: string }) {
  return <p className="text-small text-ink-muted">{`${label}: ${value}`}</p>;
}

/** The placeholder entries the list loads as, shaped like the cards the bookings will fill. */
function BookingPlaceholders() {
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

interface CancelBookingProps {
  /** The booking the visitor asked to cancel. */
  booking: Booking;
  /** What closing the confirmation reports, which writes nothing. */
  onClose: () => void;
}

/**
 * The confirmation a cancellation is asked for (`specs/06`, "My Bookings" 3).
 *
 * Nothing is written until the visitor confirms it: closing the dialog — with its own control or with
 * Escape, which the shared modal already answers — leaves the booking exactly as it was. Confirming
 * writes the one cancellation of the booking it names, and the dialog then closes, because what the
 * entry shows afterwards comes from the list the write refreshed rather than from anything this
 * dialog could say itself. A refusal keeps it open with the API's message.
 */
function CancelBooking({ booking, onClose }: CancelBookingProps) {
  const cancel = useCancelBooking();

  return (
    <Modal open title={`Cancel ${booking.event.name}?`} onClose={onClose}>
      <p className="text-body text-ink-soft">
        {`This gives your ${ticketsWord(booking.tickets)} back to the event.`}
      </p>
      {cancel.error ? (
        <Notice tone="danger" className="mt-4">
          {failureMessage(cancel.error)}
        </Notice>
      ) : null}
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          Keep booking
        </Button>
        <Button
          variant="destructive"
          busy={cancel.isPending}
          onClick={() => cancel.mutate(booking.id, { onSuccess: () => onClose() })}
        >
          {CANCEL_ACTION}
        </Button>
      </div>
    </Modal>
  );
}

/**
 * Whether a booking may still be cancelled (`specs/06`, "My Bookings" 3).
 *
 * Both halves are read from the answer the list was given: the booking is still `CONFIRMED`, and its
 * event has not started at the instant the boundary is read (`specs/05`, "Cancellation" 2) — so a
 * cancelled booking offers nothing, and neither does one whose event has begun. The API stays what
 * refuses a cancellation that lost a race with the clock.
 */
function cancellable(booking: Booking): boolean {
  return booking.status === 'CONFIRMED' && !hasStarted(booking.event.startsAt);
}

/** What a failure says where the screen has no field to mark. */
function failureMessage(error: unknown): string {
  return refusalOf(error, NO_FIELDS).message ?? UNEXPECTED_FAILURE;
}

/** A count of tickets in words, so a booking of one reads as one. */
function ticketsWord(tickets: number): string {
  return `${tickets} ${tickets === 1 ? 'ticket' : 'tickets'}`;
}
