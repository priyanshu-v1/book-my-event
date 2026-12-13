import type { UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';
import type { ReactNode } from 'react';

import { BookingModal } from '../components/BookingModal';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { EventCard } from '../components/EventCard';
import { EventCardPlaceholder } from '../components/EventCardPlaceholder';
import { EventFilterBar } from '../components/EventFilterBar';
import { HeroBand } from '../components/HeroBand';
import { LoadingState } from '../components/LoadingState';
import { useEventList } from '../hooks/useEventList';
import { BLANK_FILTERS, filtersOf, namedFiltersOf } from '../lib/eventFilters';
import type { FilterValues } from '../lib/eventFilters';
import { refusalOf } from '../lib/formRefusal';
import { useFormValues } from '../lib/formValues';
import { EVENT_SEARCH_PARAMETERS } from '../types/event';
import type { Event } from '../types/event';

/** What the loading state announces while the list is on its way. */
const LOADING_LABEL = 'Loading events';

/** What the empty state says when no upcoming event is on offer. */
const EMPTY_TITLE = 'No upcoming events';

/** What the empty state offers to do next. */
const EMPTY_HINT = 'New events appear here as soon as they are published.';

/** What the empty state says when the search itself matched nothing. */
const NO_MATCHES_TITLE = 'No events match those filters';

/** What it says before the filters it names. */
const NO_MATCHES_LEAD = 'The search was made with';

/** What the control that empties the bar is called. */
const CLEAR_FILTERS = 'Clear filters';

/** How many placeholder cards stand in for the list while it is on its way. */
const PLACEHOLDER_COUNT = 6;

/**
 * The dashboard (`specs/06-frontend-app.md`, "Screens and routes" and "Dashboard and search").
 *
 * It is where a signed-in visitor sees what is coming up: the opening band, the filter bar, then the
 * events that have not started. With no filter supplied it reads the plain list of `specs/03` — the
 * one read every role may make — and the moment a field is supplied it reads the search of
 * `specs/04`, one field per parameter of that endpoint. Either way the events are rendered in the
 * order the API answered with, because that order is part of the contract.
 *
 * What the visitor has typed is this screen's own state rather than server data, and a refusal is
 * shown against the field the API named, so nothing about the read is decided here beyond which of
 * the two answers the page is asking for.
 *
 * The booking flow starts here too, because a card is where it starts: the page holds the event its
 * dialog is open for — the one state a screen keeps about a booking, since nothing is written until
 * the dialog's own control is pressed — and hands the press down to the list. What a booking does to
 * the seats on the cards is the write's own doing: the answer refreshes the list, so a card shows
 * the seats the API counted rather than a number this screen adjusted (`useBookTickets`).
 */
export function DashboardPage() {
  const { values, change } = useFormValues<FilterValues>(BLANK_FILTERS);
  const query = useEventList(filtersOf(values));
  const [booking, setBooking] = useState<Event | null>(null);
  const refused = query.error ? refusalOf(query.error, EVENT_SEARCH_PARAMETERS) : null;

  /** Empties the bar, which is what returns the page to the plain list. */
  function clearFilters(): void {
    for (const parameter of EVENT_SEARCH_PARAMETERS) {
      change(parameter, BLANK_FILTERS[parameter]);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <HeroBand />
      <EventFilterBar values={values} onChange={change} errors={refused?.fields ?? {}} />
      <section className="flex flex-col gap-6">
        <h2 className="text-heading font-semibold text-ink">Upcoming events</h2>
        {listOf(query, refused?.message ?? null, { values, onClear: clearFilters }, setBooking)}
      </section>
      {booking ? <BookingModal event={booking} onClose={() => setBooking(null)} /> : null}
    </div>
  );
}

/**
 * What the list has to know about the filter bar: the values it is holding, so a search that matched
 * nothing can say which filters produced it, and the one thing that empties it.
 */
interface ListFilters {
  values: FilterValues;
  onClear: () => void;
}

/**
 * The list in its four states (`specs/06`, "Feedback and states"): the placeholder cards while the
 * answer is on its way, the API's own message with a retry when it could not be read, the empty
 * state when no upcoming event is on offer, and the events themselves.
 *
 * `message` is only the failure this screen has to report itself: a refusal the API described as
 * input is null here, because the field it named says so (`EventFilterBar`) and the list is left
 * where it is. A failure that arrives while events are already on screen leaves them there too,
 * because the retry belongs to a screen that has nothing to show.
 */
function listOf(
  query: UseQueryResult<Event[]>,
  message: string | null,
  filters: ListFilters,
  onBook: (event: Event) => void,
): ReactNode {
  const events = query.data ?? [];

  if (query.isPending) {
    return (
      <LoadingState label={LOADING_LABEL}>
        <EventPlaceholders />
      </LoadingState>
    );
  }

  if (message !== null && events.length === 0) {
    return <ErrorState message={message} onRetry={() => void query.refetch()} />;
  }

  if (events.length === 0) {
    return emptyStateOf(filters);
  }

  return <EventList events={events} onBook={onBook} />;
}

/**
 * What the list says when nothing is on offer (`specs/06`, "Dashboard and search" 7).
 *
 * Zero matches is never an error (`specs/04`), and a search that matched nothing is a state of its
 * own: it names the filters that produced it and offers the one control that undoes them, so the
 * visitor can see what to widen instead of guessing. The plain list keeps its own empty state and no
 * such control, because there is nothing to clear — the filters are what make the way out mean
 * something.
 */
function emptyStateOf({ values, onClear }: ListFilters): ReactNode {
  const named = namedFiltersOf(values);

  if (named.length === 0) {
    return <EmptyState title={EMPTY_TITLE}>{EMPTY_HINT}</EmptyState>;
  }

  return (
    <EmptyState
      title={NO_MATCHES_TITLE}
      action={<Button variant="secondary" onClick={onClear}>{CLEAR_FILTERS}</Button>}
    >
      {`${NO_MATCHES_LEAD} ${named.join(', ')}.`}
    </EmptyState>
  );
}

/**
 * The events the API answered, rendered in the order it gave them: the client never re-sorts,
 * because soonest-first is part of the contract (`specs/06`, "Dashboard and search" 4).
 *
 * A card's booking control reports the press it was given, and the event travels with it, so the page
 * knows which event its dialog is open for without asking a card anything in return.
 */
function EventList({
  events,
  onBook,
}: {
  events: readonly Event[];
  onBook: (event: Event) => void;
}) {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <li key={event.id}>
          <EventCard event={event} onBook={onBook} />
        </li>
      ))}
    </ul>
  );
}

/** The placeholder cards the list loads as, one per cell of the grid the events will fill. */
function EventPlaceholders() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: PLACEHOLDER_COUNT }, (_, position) => (
        <EventCardPlaceholder key={position} />
      ))}
    </div>
  );
}
