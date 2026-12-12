import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { EventCard } from '../components/EventCard';
import { EventCardPlaceholder } from '../components/EventCardPlaceholder';
import { HeroBand } from '../components/HeroBand';
import { LoadingState } from '../components/LoadingState';
import { useEventList } from '../hooks/useEventList';
import type { Event } from '../types/event';

/** What the loading state announces while the list is on its way. */
const LOADING_LABEL = 'Loading events';

/** What the empty state says when no upcoming event is on offer. */
const EMPTY_TITLE = 'No upcoming events';

/** What the empty state offers to do next. */
const EMPTY_HINT = 'New events appear here as soon as they are published.';

/** How many placeholder cards stand in for the list while it is on its way. */
const PLACEHOLDER_COUNT = 6;

/**
 * The dashboard (`specs/06-frontend-app.md`, "Screens and routes" and "Dashboard and search").
 *
 * It is where a signed-in visitor sees what is coming up: the opening band, then the events that
 * have not started, read through `specs/03`'s plain list — the one read every role may make — in
 * the order the API answered with, because that order is part of the contract.
 *
 * The filter bar that turns this page into the search of `specs/04` is the next task's; until it
 * exists the page asks for the plain list and nothing else.
 */
export function DashboardPage() {
  const query = useEventList();

  return (
    <div className="flex flex-col gap-8">
      <HeroBand />
      <section className="flex flex-col gap-6">
        <h2 className="text-heading font-semibold text-ink">Upcoming events</h2>
        {listOf(query)}
      </section>
    </div>
  );
}

/**
 * The list in its four states (`specs/06`, "Feedback and states"): the placeholder cards while the
 * answer is on its way, the API's own message with a retry when it could not be read, the empty
 * state when no upcoming event is on offer, and the events themselves.
 *
 * A failure that arrives while events are already on screen leaves the list where it is rather than
 * replacing it, because the retry belongs to a screen that has nothing to show.
 */
function listOf(query: UseQueryResult<Event[]>): ReactNode {
  const events = query.data ?? [];

  if (query.isPending) {
    return (
      <LoadingState label={LOADING_LABEL}>
        <EventPlaceholders />
      </LoadingState>
    );
  }

  if (query.error && events.length === 0) {
    return <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />;
  }

  if (events.length === 0) {
    return <EmptyState title={EMPTY_TITLE}>{EMPTY_HINT}</EmptyState>;
  }

  return <EventList events={events} />;
}

/**
 * The events the API answered, rendered in the order it gave them: the client never re-sorts,
 * because soonest-first is part of the contract (`specs/06`, "Dashboard and search" 4).
 */
function EventList({ events }: { events: readonly Event[] }) {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <li key={event.id}>
          <EventCard event={event} onBook={openBooking} />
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

/**
 * What a card's booking control reports (`specs/06`, "Booking").
 *
 * The booking modal is the phase's own task, so nothing answers the press yet. The handler is inert
 * rather than the control being disabled: an event that can still be booked is not the same as one
 * the app refuses, and the API stays what refuses a booking.
 */
function openBooking(): void {
  // The modal that answers this press arrives with the booking flow (`specs/06`, "Booking").
}
