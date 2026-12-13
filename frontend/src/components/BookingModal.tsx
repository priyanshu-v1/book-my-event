import { useState } from 'react';
import type { FormEvent } from 'react';

import { useBookTickets } from '../hooks/useBookTickets';
import { checkTicketCount } from '../lib/formChecks';
import { refusalOf } from '../lib/formRefusal';
import { formatMoney, previewTotal } from '../lib/money';
import type { Event } from '../types/event';
import { Button } from './Button';
import { Modal } from './Modal';
import { Notice } from './Notice';
import { TextInput } from './TextInput';

/** The label the ticket count carries, which is also the field a refusal names. */
const TICKETS_FIELD = 'Tickets';

/** The field's own name, so the request the form sends states what the API reads. */
const TICKETS_NAME = 'tickets';

/** The control that sends the booking. */
const BOOK_ACTION = 'Book tickets';

/** The count the dialog opens at, before the visitor has said anything. */
const FIRST_COUNT = '1';

/** What the visitor typed, and the only field a refusal about this form may mark. */
interface TicketChoice {
  tickets: string;
}

/** The fields this dialog has a place to show a message on, and the only ones a refusal may name. */
const REFUSABLE_FIELDS: readonly (keyof TicketChoice)[] = ['tickets'];

interface BookingModalProps {
  /** The event being booked, which the dialog is open for. */
  event: Event;
  /** What closing reports, so the screen that opened the dialog can forget it. */
  onClose: () => void;
}

/**
 * The booking dialog (`specs/06-frontend-app.md`, "Booking").
 *
 * It asks for one thing — a whole number of tickets — and it asks for it within the answer the card
 * was already given: at least one, and no more than the seats the event has left, stated beside the
 * control rather than worked out by the visitor. While the count is one the client can vouch for, the
 * dialog previews what those tickets cost, multiplied in exact hundredths (`lib/money.ts`); while it
 * is not, the field says why and no total is stated at all, because there is no honest number to
 * show. The API stays the authority for a seat somebody else took (`INSUFFICIENT_SEATS`) and for an
 * event that starts mid-flow (`EVENT_ALREADY_STARTED`).
 *
 * The write is the API's answer, never the preview: a booking that succeeds is confirmed with the
 * count and the total the API returned for it — that total is what a receipt would state, and the
 * preview is a courtesy — and a refusal leaves the dialog open with the API's own message, the
 * fields it named marked, and what the visitor typed left alone so the correction costs them only the
 * change. Nothing is written before the request is sent, so closing the dialog discards an unfinished
 * booking.
 */
export function BookingModal({ event, onClose }: BookingModalProps) {
  const [typed, setTyped] = useState(FIRST_COUNT);
  const book = useBookTickets();
  const booked = book.data ?? null;
  const refused = book.error ? refusalOf(book.error, REFUSABLE_FIELDS) : null;
  const refusedCount = refused?.fields.tickets ?? checkTicketCount(typed, event.seatsAvailable);

  /** Typing again is a fresh attempt, so a refusal about the count the visitor is changing goes. */
  function onCount(changed: string): void {
    setTyped(changed);
    book.reset();
  }

  function onSubmit(submitted: FormEvent<HTMLFormElement>): void {
    submitted.preventDefault();

    if (refusedCount !== undefined) {
      return;
    }

    book.mutate({ eventId: event.id, tickets: Number(typed) });
  }

  return (
    <Modal open title={`Book tickets for ${event.name}`} onClose={onClose}>
      {booked ? (
        <Notice tone="success">
          {`Booked ${ticketsWord(booked.tickets)} for ${formatMoney(booked.totalPrice)}.`}
        </Notice>
      ) : (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          {refused?.message ? <Notice tone="danger">{refused.message}</Notice> : null}
          <TextInput
            label={TICKETS_FIELD}
            name={TICKETS_NAME}
            type="number"
            min={1}
            step={1}
            max={event.seatsAvailable}
            value={typed}
            onChange={(changed) => onCount(changed.target.value)}
            message={refusedCount ?? seatsBound(event.seatsAvailable)}
            tone={refusedCount ? 'error' : 'hint'}
          />
          {refusedCount ? null : (
            <p className="text-body text-ink-soft">
              {`Total: ${formatMoney(previewTotal(event.ticketPrice, Number(typed)))}`}
            </p>
          )}
          <div className="mt-2 flex justify-end">
            <Button type="submit" busy={book.isPending}>
              {BOOK_ACTION}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

/**
 * The seats the event has left, stated as the count's own bound.
 *
 * It is the hint the field carries while there is nothing wrong with what the visitor typed, so the
 * bound is read rather than guessed at ("Booking" 2), and it is named as the control's description
 * where a refusal replaces it.
 */
function seatsBound(seatsAvailable: number): string {
  return `${seatsAvailable} ${seatsAvailable === 1 ? 'seat is' : 'seats'} available.`;
}

/** A count of tickets in words, so a booking of one reads as one. */
function ticketsWord(tickets: number): string {
  return `${tickets} ${tickets === 1 ? 'ticket' : 'tickets'}`;
}
