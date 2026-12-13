import { QueryClient } from '@tanstack/react-query';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { MY_BOOKINGS_KEY } from '../hooks/queryKeys';
import { storeSession } from '../lib/sessionStorage';
import { bookingFixture } from '../test/fixtures/bookings';
import { TEST_EVENT } from '../test/fixtures/events';
import { refusal, TEST_ADMIN_SESSION } from '../test/mocks/handlers';
import { addSeatsUrl, eventAnswer, eventsAnswer, eventsUrl, eventUrl } from '../test/mocks/events';
import { server } from '../test/mocks/server';
import { renderWithProviders } from '../test/renderWithProviders';
import type { Event } from '../types/event';
import { AdminEventsPage } from './AdminEventsPage';

/**
 * The admin event list (`specs/06-frontend-app.md`, "Admin screens" and "Feedback and states").
 *
 * It reads the manageable events — the list `specs/03` gives every signed-in user, which is the one
 * read this screen shares with the dashboard — and carries the three actions an event has: the way
 * to its edit form, the top-up that raises its capacity, and the cancellation that ends it. Each
 * action is pinned at the address it calls, so an action wired to the wrong event would send an
 * unhandled request and fail a case rather than pass on the strength of any request at all.
 *
 * Two things belong to this screen alone. Cancelling an event is not a quiet write: it cancels the
 * confirmed bookings the event had sold (`specs/03`, Cancel 3; `specs/05`, the cascade), so it asks
 * for a confirmation that names the event and says so, and it writes nothing until the visitor
 * gives it — closing the dialog leaves the event exactly as it was. Adding seats is the one path a
 * capacity moves, so that dialog asks for a whole number of at least one and states the capacity the
 * answer would produce, and the count is checked for shape while the API stays what refuses a
 * capacity its column could not hold (a 400 whose `details` name `seats`, which is why that refusal
 * is marked on the field rather than shown as a general failure).
 *
 * Every successful write refreshes the lists it affects (`specs/06`, the invalidation table): a
 * top-up refreshes the event lists, which is where the seats it moved are read, and a cancellation
 * refreshes the event lists *and* the caller's own bookings, because the cascade cancels bookings
 * that are read on another screen. The event list is read as the administrator sees it — the seats
 * that changed, the event that has left — while the bookings, which this page never renders, are
 * read from the mark the write left on the cached list. A refused write refreshes nothing
 * ("Business rules" 8), which is why the refresh is read after a success alone.
 *
 * What no case states, deliberately: the wording between the labels a case has to find, the success
 * confirmations, and the loading and error states — built to `specs/06`'s feedback table and pinned
 * by no suite, as the dashboard's error state already is. The status the list carries is read as the
 * answer's own word, because `GET /api/events` lists active events and nothing else.
 */

/** The page's own title, which is also what the header's navigation calls this screen. */
const PAGE_TITLE = 'Admin events';

/** The control that leads to the create form, and the one an entry carries to its edit form. */
const CREATE_LINK = 'Create event';
const EDIT_LINK = 'Edit';

/** The two actions an entry carries, each of which opens a dialog of its own. */
const ADD_SEATS = 'Add seats';
const CANCEL_ACTION = 'Cancel event';

/** The seats the event's own counters state, as the entry states them (`TEST_EVENT`: 3 of 200). */
const SEATS_LINE = '3 of 200 seats available';

/** The same line once the top-up has been applied, which is what the refreshed list answers with. */
const SEATS_LINE_AFTER = '13 of 210 seats available';

/** The status the event the API listed is in, in the words the badge carries. */
const STATUS_WORD = 'Active';

/** The field the add-seats dialog asks for, and its own bounds. */
const SEATS_FIELD = 'Seats';

/** What that dialog says about a count nobody typed, and about one that is not a whole number. */
const NO_SEATS = 'Enter the number of seats.';
const NOT_A_WHOLE_NUMBER = 'Enter a whole number of at least one seat.';

/** The top-up a case gives, and the capacity the event would then hold: 200 + 10. */
const ADDED_SEATS = 10;
const ADDED_SEATS_TYPED = '10';
const CAPACITY_AFTER = '210';

/** What `specs/00` sends as a validation refusal's own message; `details` carries the fields. */
const INVALID_INPUT = 'The request contains invalid input';

/** What the API says about a capacity the column cannot hold, against the field it names. */
const CAPACITY_REFUSED = 'The capacity cannot go above 2147483647';

/** Renders the page as its route mounts it: with an administrator's session, inside the router. */
function renderAdminEvents(queryClient?: QueryClient) {
  storeSession(TEST_ADMIN_SESSION);

  return renderWithProviders(
    <MemoryRouter>
      <AdminEventsPage />
    </MemoryRouter>,
    queryClient,
  );
}

/**
 * The entry one event is listed as.
 *
 * An entry has no accessible name of its own and the event it is for is the one thing a list of
 * events cannot hold twice, so the name it states is how a case finds it and then reads the rest
 * from inside it — the way My Bookings' own suite reads one of its entries.
 */
async function entryFor(event: Event): Promise<HTMLElement> {
  const name = await screen.findByText(event.name);
  const entry = name.closest('li');

  if (entry === null) {
    throw new Error(`${event.name} is not stated inside an event entry`);
  }

  return entry;
}

/** The entry's control that opens the dialog the given words name. */
async function actionIn(event: Event, action: string): Promise<HTMLElement> {
  return within(await entryFor(event)).getByRole('button', { name: action });
}

/** The dialog an action opened, which is where a confirmation and its own fields are read. */
function dialog(): HTMLElement {
  return screen.getByRole('dialog');
}

/** The add-seats dialog's own field, so its bounds and its message are read where they are shown. */
function seatsField(): HTMLElement {
  return within(dialog()).getByLabelText(SEATS_FIELD);
}

/** The control that confirms the add-seats dialog. */
function addSeatsControl(): HTMLElement {
  return within(dialog()).getByRole('button', { name: ADD_SEATS });
}

/** The line that states the capacity the top-up would produce, read by the word it is labelled with. */
function capacityLine(): HTMLElement {
  return screen.getByText(statesCapacity);
}

/** Whether a line states a capacity, so no other line of the dialog is read as one. */
function statesCapacity(line: string): boolean {
  return line.startsWith('Capacity');
}

/** Sets a field in one change, which is how a control holding an amount is set. */
function enterInto(field: HTMLElement, value: string): void {
  fireEvent.change(field, { target: { value } });
}

/** The same event, as the API answers it once it has been cancelled. */
function cancelledOf(event: Event): Event {
  return { ...event, status: 'CANCELLED', cancelledAt: new Date().toISOString() };
}

/** The same event, with both counters raised by a top-up, which is what adding seats moves. */
function raisedBy(event: Event, seats: number): Event {
  return {
    ...event,
    totalSeats: event.totalSeats + seats,
    seatsAvailable: event.seatsAvailable + seats,
  };
}

/** Answers the cancellation of `event`, recording every address that reached it. */
function recordCancellation(event: Event): string[] {
  const asked: string[] = [];

  server.use(
    http.delete(eventUrl(event.id), ({ request }) => {
      asked.push(request.url);

      return eventAnswer(cancelledOf(event), 200);
    }),
  );

  return asked;
}

/** Answers the top-up of `event`, recording the body of every request that reached it. */
function recordAddSeats(event: Event) {
  const sent = vi.fn();

  server.use(
    http.post(addSeatsUrl(event.id), async ({ request }) => {
      sent(await request.json());

      return eventAnswer(raisedBy(event, ADDED_SEATS), 200);
    }),
  );

  return sent;
}

/**
 * A cache holding the caller's bookings, which this page never reads.
 *
 * Only that list is seeded, and deliberately: a write refreshes it, it has no observer here, so the
 * mark the write leaves on it is the one piece of evidence that cannot be confused with a refetch.
 * The event lists are the opposite case — this page reads them, so the refresh is read from the
 * list itself, which is what the administrator sees change.
 */
function cacheHoldingBookings(): QueryClient {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  client.setQueryData(MY_BOOKINGS_KEY, [bookingFixture()]);

  return client;
}

/**
 * Answers the event list with each of `answers` in turn — the last one repeating — and records every
 * address the page asked.
 *
 * A case that says what the list shows once a write has refreshed it answers twice: the list as the
 * administrator found it, then the list as the API answers afterwards. At least one answer belongs in
 * the array, which is then the answer every request receives.
 */
function answerEventsInTurn(answers: Event[][]): string[] {
  const asked: string[] = [];
  let call = 0;

  server.use(
    http.get(eventsUrl(), ({ request }) => {
      asked.push(request.url);

      const answer = answers[Math.min(call, answers.length - 1)];
      call += 1;

      return eventsAnswer(answer);
    }),
  );

  return asked;
}

describe('AdminEventsPage', () => {
  it('lists the manageable events with their actions', async () => {
    renderAdminEvents();

    expect(await screen.findByRole('heading', { name: PAGE_TITLE })).toBeVisible();

    const entry = await entryFor(TEST_EVENT);

    expect(entry).toHaveTextContent(TEST_EVENT.eventCode);
    expect(entry).toHaveTextContent(SEATS_LINE);
    expect(entry).toHaveTextContent(STATUS_WORD);
    expect(within(entry).getByRole('link', { name: EDIT_LINK })).toHaveAttribute(
      'href',
      `/admin/events/${TEST_EVENT.id}/edit`,
    );
    expect(within(entry).getByRole('button', { name: ADD_SEATS })).toBeVisible();
    expect(within(entry).getByRole('button', { name: CANCEL_ACTION })).toBeVisible();
    expect(screen.getByRole('link', { name: CREATE_LINK })).toHaveAttribute(
      'href',
      '/admin/events/new',
    );
  });

  it('asks before cancelling an event, and writes nothing until it is given', async () => {
    const user = userEvent.setup();
    const cancelled = recordCancellation(TEST_EVENT);
    renderAdminEvents();

    await user.click(await actionIn(TEST_EVENT, CANCEL_ACTION));

    const confirmation = dialog();

    expect(confirmation).toBeVisible();
    expect(confirmation).toHaveTextContent(TEST_EVENT.name);
    expect(confirmation).toHaveTextContent(/bookings/i);
    expect(cancelled).toHaveLength(0);

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(cancelled).toHaveLength(0);
    expect(await entryFor(TEST_EVENT)).toHaveTextContent(STATUS_WORD);
  });

  it('cancels the event the visitor confirmed, refreshing both lists it affects', async () => {
    const user = userEvent.setup();
    const client = cacheHoldingBookings();
    const asked = recordCancellation(TEST_EVENT);
    // The event leaves the list once it is cancelled, because `specs/03` lists active events alone.
    answerEventsInTurn([[TEST_EVENT], []]);
    renderAdminEvents(client);

    await user.click(await actionIn(TEST_EVENT, CANCEL_ACTION));
    await user.click(within(dialog()).getByRole('button', { name: CANCEL_ACTION }));

    await waitFor(() => {
      expect(asked).toHaveLength(1);
    });
    await waitFor(() => {
      expect(screen.queryByText(TEST_EVENT.name)).not.toBeInTheDocument();
    });
    expect(client.getQueryState(MY_BOOKINGS_KEY)?.isInvalidated).toBe(true);
  });

  it('asks for a whole number of seats and states the capacity it will produce', async () => {
    const user = userEvent.setup();
    renderAdminEvents();

    await user.click(await actionIn(TEST_EVENT, ADD_SEATS));

    expect(seatsField()).toHaveAttribute('type', 'number');
    expect(seatsField()).toHaveAttribute('min', '1');
    expect(seatsField()).toHaveAttribute('step', '1');

    enterInto(seatsField(), ADDED_SEATS_TYPED);

    // The capacity the answer would produce — the event's capacity plus the top-up. A dialog that
    // added it to the seats left instead would state 13, the count a local adjustment would give.
    expect(capacityLine()).toHaveTextContent(CAPACITY_AFTER);
  });

  it('refuses a count that is not a whole number of at least one', async () => {
    const user = userEvent.setup();
    const added = recordAddSeats(TEST_EVENT);
    renderAdminEvents();

    await user.click(await actionIn(TEST_EVENT, ADD_SEATS));
    await user.click(addSeatsControl());

    expect(seatsField()).toBeInvalid();
    expect(seatsField()).toHaveAccessibleDescription(NO_SEATS);

    for (const count of ['0', '1.5']) {
      enterInto(seatsField(), count);
      await user.click(addSeatsControl());

      expect(seatsField()).toBeInvalid();
      expect(seatsField()).toHaveAccessibleDescription(NOT_A_WHOLE_NUMBER);
    }

    expect(added).not.toHaveBeenCalled();
  });

  it('asks the API to add the seats the visitor chose, refreshing the event lists', async () => {
    const user = userEvent.setup();
    const sent = recordAddSeats(TEST_EVENT);
    // What the API answers once the top-up is applied: both counters raised by the same amount.
    answerEventsInTurn([[TEST_EVENT], [raisedBy(TEST_EVENT, ADDED_SEATS)]]);
    renderAdminEvents();

    await user.click(await actionIn(TEST_EVENT, ADD_SEATS));
    enterInto(seatsField(), ADDED_SEATS_TYPED);
    await user.click(addSeatsControl());

    await waitFor(() => {
      expect(sent).toHaveBeenCalledWith({ seats: ADDED_SEATS });
    });
    await waitFor(async () => {
      expect(await entryFor(TEST_EVENT)).toHaveTextContent(SEATS_LINE_AFTER);
    });
  });

  it('marks the seats field with the message the API sent for it', async () => {
    const user = userEvent.setup();
    const details = [{ field: 'seats', message: CAPACITY_REFUSED }];
    server.use(
      http.post(addSeatsUrl(TEST_EVENT.id), () =>
        refusal({ code: 'VALIDATION_ERROR', message: INVALID_INPUT, details }, 400),
      ),
    );
    renderAdminEvents();

    await user.click(await actionIn(TEST_EVENT, ADD_SEATS));
    enterInto(seatsField(), ADDED_SEATS_TYPED);
    await user.click(addSeatsControl());

    await waitFor(() => {
      expect(seatsField()).toHaveAccessibleDescription(CAPACITY_REFUSED);
    });
    expect(seatsField()).toBeInvalid();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
