import { useId } from 'react';

import { CATEGORY_TREATMENTS } from '../lib/categoryTreatments';
import { cn } from '../lib/cn';
import { formatEventStart } from '../lib/dates';
import { formatMoney } from '../lib/money';
import type { Event, EventCategory } from '../types/event';
import { Badge } from './Badge';
import { Button } from './Button';
import { Card } from './Card';
import { CategoryMotif } from './CategoryMotif';

/**
 * The event card (`specs/06-frontend-app.md`, "Dashboard and search").
 *
 * It is the whole surface for an event — there is deliberately no details route — so it carries
 * everything a visitor needs in order to decide: the category's artwork and its words, the name, the
 * venue, the start date and time, the price and the seats that are left. Booking starts here too, and
 * the control is the card's only action.
 *
 * That control is always offered and is disabled in the two states the client already knows from the
 * answer it was given: every seat is taken, or the start instant has been reached. The reason is
 * stated in text and named as the control's accessible description, so it is never carried by colour
 * or by a disabled state alone. The API stays the authority for both refusals — an event that starts
 * between this render and the booking is refused with `EVENT_ALREADY_STARTED`, and a seat won by
 * somebody else with `INSUFFICIENT_SEATS` — and the card shows the API's answer again on the next
 * refresh.
 */

/** What a card says once every seat has been taken. */
const SOLD_OUT_REASON = 'Sold out — every seat is taken.';

/** What a card says once the event has started. */
const STARTED_REASON = 'This event has already started.';

/**
 * The words a card writes for a category.
 *
 * The API stores and answers a category in capitals (`specs/01-data-model.md`), which is not how a
 * reader reads it, so the four are written out here. Keying the map by the contract's own type is
 * what makes a fifth category a compile error rather than a blank word.
 */
const CATEGORY_LABELS: Record<EventCategory, string> = {
  CONCERT: 'Concert',
  CONFERENCE: 'Conference',
  SPORTS: 'Sports',
  THEATRE: 'Theatre',
};

interface EventCardProps {
  event: Event;
  /** What a press of the booking control reports, so the screen can open the booking flow. */
  onBook: (event: Event) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const reasonId = useId();
  const reason = unbookableReason(event);
  const treatment = CATEGORY_TREATMENTS[event.category];

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <div className={cn('h-32 shrink-0 bg-linear-to-br', treatment.gradient)}>
        <CategoryMotif category={event.category} />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <Badge category={event.category} className="self-start">
          {CATEGORY_LABELS[event.category]}
        </Badge>
        <h3 className="text-heading font-semibold text-ink">{event.name}</h3>
        <p className="text-small text-ink-muted">{event.venue}</p>
        <p className="text-small text-ink-muted">{formatEventStart(event.startsAt)}</p>
        <p className="text-small text-ink-muted">{seatsLeft(event.seatsAvailable)}</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <p className="text-heading font-semibold text-primary">
            {formatMoney(event.ticketPrice)}
          </p>
          <Button
            onClick={() => onBook(event)}
            disabled={reason !== null}
            aria-describedby={reason ? reasonId : undefined}
          >
            Book
          </Button>
        </div>
        {reason ? (
          <p id={reasonId} className="text-small text-ink-muted">
            {reason}
          </p>
        ) : null}
      </div>
    </Card>
  );
}

/**
 * Why the booking control is disabled, or null while the event can still be booked.
 *
 * Both states are read from the answer the card was given, and neither is guessed at: no seat is
 * left, or the start instant has been reached — the boundary the API refuses a booking at
 * (`specs/05`, business rule 5), so the card never disagrees with the answer a request for that seat
 * would get. A sold-out event that has also started says the first of the two; `specs/06` fixes no
 * order between them.
 */
function unbookableReason(event: Event): string | null {
  if (event.seatsAvailable < 1) {
    return SOLD_OUT_REASON;
  }

  return hasStarted(event.startsAt) ? STARTED_REASON : null;
}

/**
 * True once an event's start instant has been reached, read exactly as the API reads it: at or after
 * the instant an event has begun (`specs/05`, business rule 5).
 *
 * Local to the card for now: it is the first surface that reads an instant against the clock, and the
 * second reader is the moment to give the comparison one home.
 */
function hasStarted(startsAt: string): boolean {
  return new Date(startsAt).getTime() <= Date.now();
}

/** How many seats are left, in words, so that the single seat left reads as one. */
function seatsLeft(seatsAvailable: number): string {
  return `${seatsAvailable} ${seatsAvailable === 1 ? 'seat' : 'seats'} left`;
}
