import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { storeSession } from '../lib/sessionStorage';
import { bookingFixture } from '../test/fixtures/bookings';
import { eventFixture, TEST_EVENT } from '../test/fixtures/events';
import { bookingAnswer, bookUrl } from '../test/mocks/bookings';
import { refusal, TEST_API_BASE_URL, TEST_SESSION } from '../test/mocks/handlers';
import { server } from '../test/mocks/server';
import { renderWithProviders } from '../test/renderWithProviders';
import type { ApiErrorBody, ApiSuccess } from '../types/api';
import type { Event, EventCategory } from '../types/event';
import { DashboardPage } from './DashboardPage';

/**
 * The dashboard (`specs/06-frontend-app.md`, "Dashboard and search" and "Feedback and states").
 *
 * The dashboard is where a signed-in visitor sees what is coming up, so it reads the plain upcoming
 * list — the list `specs/03` gives every role — and shows one of three things: placeholder cards
 * while that answer is on its way, the events it answered in the order they arrived in, or the
 * empty state when nothing is on offer. Every case renders the screen the route guard mounts, with
 * a session already stored, and reads what a visitor sees; none of them signs in or describes the
 * page's insides.
 *
 * What the page asks for is part of the contract too. With no filter applied the request is the
 * plain list and carries no query at all; as soon as one filter is supplied the page switches to
 * `GET /api/events/search` with the parameter that filter maps onto, one-to-one with the
 * parameters of `specs/04-event-search.md` ("Dashboard and search" 1 and 2). That is why a case
 * reads the address the page asked, parsed into parameters, rather than only that a request
 * happened: the parameters are the contract, and a field wired to the wrong one would still make a
 * request. Emptying every filter returns the page to the plain list, and a filter the API refuses
 * is shown against the field the API names, with the message the API sent and no general failure
 * beside it — the refusal names one field, so the "Invalid input" row of the feedback table applies
 * rather than the "Error" row ("Dashboard and search" 2 and 3).
 *
 * Zero matches is an empty state and never an error (`specs/04`, "Dashboard and search" 7), and a
 * search that matched nothing is a state of its own: it names every filter the search was made
 * with — the label its field carries, then the value the visitor supplied — mentions no field the
 * visitor left empty, and offers one control that empties the bar and reads the plain list again,
 * with no query at all. A date is named as the calendar day the visitor picked rather than the
 * instant the request carries, because the day is what they recognise. The plain list's own empty
 * state keeps no such control, since a way out of the filters is for a filtered list to have
 * ("Feedback and states").
 *
 * The booking flow reaches the page too, because a press on a card is where it starts and a card is
 * where the seats a booking leaves show: pressing the control opens the modal for that event, and a
 * booking that succeeds refreshes the list, so the seats on the card are the ones the API answered
 * with rather than a count the page adjusted itself (`specs/06`, "Booking" 5, the invalidation table
 * and cache rules 1 and 2). The refreshed answer deliberately carries fewer seats than the first
 * without carrying the number a local decrement would produce, which is what tells the two apart.
 *
 * Deliberately not pinned here: the filtered state's own title and the wording between its
 * descriptions, what the list shows behind a refused filter, a fragment of whitespace on its own,
 * and the error state, which no suite reaches yet. The card's own fields belong to
 * `EventCard.test.tsx`, and what the modal does with a refusal belongs to `BookingModal.test.tsx`.
 */

/** The endpoint the plain upcoming list is read through (`specs/03-events.md`). */
const EVENTS_URL = `${TEST_API_BASE_URL}/events`;

/** The endpoint a filtered list is read through (`specs/04-event-search.md`). */
const SEARCH_URL = `${TEST_API_BASE_URL}/events/search`;

/** The search endpoint's path, which is how a recorded address is read back as an endpoint. */
const SEARCH_PATH = new URL(SEARCH_URL).pathname;

/**
 * The filter bar's fields, by the label a visitor reads — one per parameter of `specs/04`, so the
 * name a case drives a field by and the parameter it has to reach are read side by side.
 */
const NAME_FIELD = 'Name';
const VENUE_FIELD = 'Venue';
const CATEGORY_FIELD = 'Category';
const DATE_FROM_FIELD = 'From date';
const DATE_TO_FIELD = 'To date';
const MIN_PRICE_FIELD = 'Min price';
const MAX_PRICE_FIELD = 'Max price';

/** The bar's seven fields, by the label a visitor reads, so a case can walk the whole bar. */
const FILTER_FIELDS = [
  NAME_FIELD,
  VENUE_FIELD,
  CATEGORY_FIELD,
  DATE_FROM_FIELD,
  DATE_TO_FIELD,
  MIN_PRICE_FIELD,
  MAX_PRICE_FIELD,
];

/** What a case puts in each field, and therefore what the page has to send. */
const NAME_FRAGMENT = 'rock';
const VENUE_FRAGMENT = 'Nehru';
/** One of the four categories `specs/01-data-model.md` defines. */
const CATEGORY: EventCategory = 'CONCERT';
/** The empty choice of the category field: no category is being filtered on. */
const NO_CATEGORY = '';
/** Two local calendar days, the second later than the first, so either order can be asked for. */
const FIRST_DAY = '2027-02-15';
const SECOND_DAY = '2027-03-20';
/** Two amounts, the second larger than the first. */
const LOWER_PRICE = '500';
const HIGHER_PRICE = '2000';

/** What `specs/00` sends as a validation refusal's own message; `details` carries the fields. */
const INVALID_INPUT = 'The request contains invalid input';

/** What `specs/04` rule 3 answers a reversed date range with — the closing bound's own words. */
const REVERSED_DATE_RANGE = 'dateTo must not be earlier than dateFrom';

/** The same for the two price bounds. */
const REVERSED_PRICE_RANGE = 'maxPrice must not be below minPrice';

/** What the loading state says while the list is on its way. */
const LOADING_LABEL = 'Loading events';

/** What the empty state says when no upcoming event is on offer. */
const EMPTY_TITLE = 'No upcoming events';

/** What the empty state offers to do next. */
const EMPTY_HINT = 'New events appear here as soon as they are published.';

/** What the control that empties the bar is called — the words `EmptyState`'s own suite gives it. */
const CLEAR_FILTERS = 'Clear filters';

/** How a visitor reads the category they picked, which is how the empty state names it. */
const CATEGORY_WORD = 'Concert';

/**
 * The filters named as the empty state names them (`specs/06`, "Dashboard and search" 7): the label
 * the field carries, then the value the visitor supplied.
 *
 * A date is named as the calendar day the control spells rather than the instant the request
 * carries, because the day is the one the visitor picked; a price is named exactly as it was
 * typed; and a category is named in words. Each is written out here rather than read back from the
 * app's own maps, so a case states what a visitor reads instead of agreeing with whatever the app
 * now holds.
 */
const NAME_NAMED = `${NAME_FIELD}: ${NAME_FRAGMENT}`;
const VENUE_NAMED = `${VENUE_FIELD}: ${VENUE_FRAGMENT}`;
const CATEGORY_NAMED = `${CATEGORY_FIELD}: ${CATEGORY_WORD}`;
const DATE_FROM_NAMED = `${DATE_FROM_FIELD}: ${FIRST_DAY}`;
const DATE_TO_NAMED = `${DATE_TO_FIELD}: ${SECOND_DAY}`;
const MIN_PRICE_NAMED = `${MIN_PRICE_FIELD}: ${LOWER_PRICE}`;
const MAX_PRICE_NAMED = `${MAX_PRICE_FIELD}: ${HIGHER_PRICE}`;

/** Every filter of `specs/04`, as the empty state is to name them, one string each. */
const ALL_FILTERS_NAMED = [
  NAME_NAMED,
  VENUE_NAMED,
  CATEGORY_NAMED,
  DATE_FROM_NAMED,
  DATE_TO_NAMED,
  MIN_PRICE_NAMED,
  MAX_PRICE_NAMED,
];

/** What the subset case supplies, and the fields it never fills in; between them, the seven. */
const SUPPLIED_FILTERS_NAMED = [NAME_NAMED, CATEGORY_NAMED, MIN_PRICE_NAMED];
const UNSENT_FILTER_LABELS = [VENUE_FIELD, DATE_FROM_FIELD, DATE_TO_FIELD, MAX_PRICE_FIELD];

/**
 * The test id a placeholder card carries. A placeholder says nothing itself, so it has no role a
 * case could ask for — the same reason `Skeleton.test.tsx` asks for one by test id.
 */
const PLACEHOLDER_CARD = 'event-card-placeholder';

/** The card's booking control, which is where a booking starts. */
const BOOK_CONTROL = 'Book';

/** The control that sends the booking, and the count field — words `BookingModal.test.tsx` pins too. */
const BOOK_ACTION = 'Book tickets';
const TICKETS_FIELD = 'Tickets';

/** What a card says about the seats it has left, before and after the booking a case makes. */
const SEATS_BEFORE_BOOKING = '3 seats left';
const SEATS_AFTER_BOOKING = '1 seat left';

/** What the page would show had it decremented the counter itself: three seats less one ticket. */
const SEATS_COUNTED_LOCALLY = '2 seats left';

/** A day, so a case's two events sit plainly on either side of one another. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** An instant `days` from now. */
function inDays(days: number): string {
  return new Date(Date.now() + days * DAY_MS).toISOString();
}

/** The sooner of the two events a case lists. */
const SOONER = eventFixture({ startsAt: inDays(30) });

/**
 * The later one, which the API would list second, with an id of its own so the list's keys differ.
 */
const LATER = eventFixture({
  id: '4b8d1e6f-9a3c-4f27-b6d0-7c5e8a1f2b34',
  eventCode: 'FOUNDERS-2027',
  name: 'Founders Conference',
  startsAt: inDays(60),
});

/**
 * Answers the plain upcoming list with `events`, in the order it is given, recording the address
 * every request asked for.
 *
 * The page renders the answer as it arrives, so the order here is the case's: answering the later
 * event first is what tells a page that keeps the API's order apart from one that re-sorts it.
 */
function answerEvents(events: Event[]): string[] {
  const asked: string[] = [];

  server.use(
    http.get(EVENTS_URL, ({ request }) => {
      asked.push(request.url);

      return HttpResponse.json({
        success: true,
        data: { events },
      } satisfies ApiSuccess<{ events: Event[] }>);
    }),
  );

  return asked;
}

/**
 * Answers the plain list, then answers it differently once a booking has been written, recording
 * every address the page asked.
 *
 * The second answer is what a card has to show once the booking exists (`specs/06`, "Booking" 5),
 * and it carries fewer seats than the first without carrying the number a local decrement would
 * produce: a page that kept a count of its own would show two seats where the API answered one.
 * Somebody else taking a seat while this visitor books is what makes that difference real rather
 * than artificial.
 */
function answerEventsAroundBooking(): string[] {
  const asked: string[] = [];
  let booked = false;

  server.use(
    http.post(bookUrl(TEST_EVENT.id), () => {
      booked = true;

      return bookingAnswer(bookingFixture({ tickets: 1, totalPrice: 1250.5 }), 201);
    }),
    http.get(EVENTS_URL, ({ request }) => {
      asked.push(request.url);

      return listAnswer([booked ? eventFixture({ seatsAvailable: 1 }) : TEST_EVENT]);
    }),
  );

  return asked;
}

/** Holds the list open until the case lets it go, so the loading state can be seen. */
function holdEvents(): () => void {
  let release = () => {};

  const held = new Promise<void>((resolve) => {
    release = resolve;
  });

  server.use(
    http.get(EVENTS_URL, async () => {
      await held;

      return HttpResponse.json({
        success: true,
        data: { events: [TEST_EVENT] },
      } satisfies ApiSuccess<{ events: Event[] }>);
    }),
  );

  return release;
}

/**
 * The list answer both endpoints give, in the envelope's own shape.
 *
 * Both addresses answer the same events, because what a filter case reads is which endpoint was
 * asked, not which list ends up rendered.
 */
function listAnswer(events: Event[]) {
  return HttpResponse.json({
    success: true,
    data: { events },
  } satisfies ApiSuccess<{ events: Event[] }>);
}

/**
 * Answers both list endpoints, recording the address of every request the page made.
 *
 * One recorder serves both addresses, because what a filter case has to read is which endpoint the
 * page asked *and* what it carried: the plain list at the start, the search as soon as a filter is
 * supplied, and the plain list again once the bar is emptied (`specs/06`, "Dashboard and search" 1
 * and 2).
 */
function answerLists(events: Event[] = [TEST_EVENT]): string[] {
  const asked: string[] = [];

  server.use(
    http.get(EVENTS_URL, ({ request }) => {
      asked.push(request.url);

      return listAnswer(events);
    }),
    http.get(SEARCH_URL, ({ request }) => {
      asked.push(request.url);

      return listAnswer(events);
    }),
  );

  return asked;
}

/**
 * Answers the search with nothing while the plain list keeps an answer of its own, recording every
 * address the page asked.
 *
 * A search that matched nothing is the state the cases below are about (`specs/06`, "Dashboard and
 * search" 7), and the two endpoints have to answer differently for a case to watch the page come
 * back to the plain list: `answerLists` answers both with one list, which is what the filter cases
 * above need, so this recorder is its own. An empty plain list is how the plain empty state is
 * reached again once the filters are cleared.
 */
function answerSearchWithNothing(plain: Event[] = [TEST_EVENT]): string[] {
  const asked: string[] = [];

  server.use(
    http.get(EVENTS_URL, ({ request }) => {
      asked.push(request.url);

      return listAnswer(plain);
    }),
    http.get(SEARCH_URL, ({ request }) => {
      asked.push(request.url);

      return listAnswer([]);
    }),
  );

  return asked;
}

/**
 * The element the empty state names the filters in, found by one description a case knows it
 * carries.
 *
 * `specs/06` calls the descriptions one readable sentence, so they share an element and a case
 * reads that element as a whole rather than asking for each description on its own: an exact-text
 * lookup would find it only if a case wrote the whole sentence out, which would pin the wording
 * between the descriptions as well as the descriptions themselves. It throws rather than answering
 * null, so it belongs inside a `waitFor` wherever the state may not be on screen yet.
 */
function filterSentence(anchor: string): HTMLElement {
  return screen.getByText((content) => content.includes(anchor));
}

/**
 * A matcher for any element that names the filter whose field carries `label`.
 *
 * The colon is what makes it the empty state's own wording: the bar's field labels carry none, so
 * an assertion that this matches nothing is about what the state says rather than about the form.
 */
function namesFilter(label: string) {
  return (content: string) => content.includes(`${label}:`);
}

/** One request the page made, read as the endpoint it went to and the parameters it carried. */
interface ListRequest {
  /** The path of the endpoint — the plain list, or the search beside it. */
  path: string;
  /** The query parameters, so one filter can be stated on its own. */
  params: Record<string, string>;
}

/**
 * Reads the addresses the page asked as the endpoint and the parameters of each request.
 *
 * MSW matches a handler's path and ignores its query, so the list that ends up rendered cannot tell
 * one filter from another: the address is the only evidence of what was asked, and parsing it is
 * what lets a case state the parameters themselves rather than the order a query string was built
 * in.
 */
function requestsOf(asked: readonly string[]): ListRequest[] {
  return asked.map((url) => {
    const { pathname, searchParams } = new URL(url);

    return { path: pathname, params: Object.fromEntries(searchParams) };
  });
}

/** The search endpoint, asked with exactly these parameters — what a filter case has to see. */
function searchRequest(params: Record<string, string>): ListRequest {
  return { path: SEARCH_PATH, params };
}

/**
 * The two instants a local calendar day becomes.
 *
 * `specs/04` bounds `startsAt` by instant, so a day the visitor picks is read as whole days in
 * their own zone: the opening bound is that day's local midnight, and the closing one is the last
 * millisecond of the day, because a bound that stopped at midnight would leave the day the visitor
 * named outside its own range. Both are built through the platform's own date arithmetic, so the
 * case states the rule rather than a zone.
 */
function dayBounds(day: string): { from: string; to: string } {
  const [year, month, date] = day.split('-').map((part) => Number(part));

  return {
    from: new Date(year, month - 1, date).toISOString(),
    to: new Date(year, month - 1, date, 23, 59, 59, 999).toISOString(),
  };
}

/** One reversed range, as `specs/04` rule 3 refuses it. */
interface ReversedRange {
  /** The two parameters whose order the rule is about; a range is only reversed with both. */
  bounds: readonly [string, string];
  /** The bound the refusal names — the one that closes the range. */
  refused: string;
  /** The message the API sends for it. */
  message: string;
}

/**
 * Answers a reversed range the way the API does, recording every search address.
 *
 * `specs/04` rule 3 refuses the pair, so a search carrying only one of the two bounds is answered
 * normally: that keeps the refusal the answer to the range the visitor completed rather than to the
 * first bound they picked, and it is why a case reads the refusal only once both bounds are on the
 * address.
 */
function refuseReversedRange(range: ReversedRange): string[] {
  const asked: string[] = [];

  server.use(
    http.get(SEARCH_URL, ({ request }) => {
      asked.push(request.url);

      const bounds = new URL(request.url).searchParams;

      if (!range.bounds.every((bound) => bounds.has(bound))) {
        return listAnswer([]);
      }

      const body: ApiErrorBody = {
        code: 'VALIDATION_ERROR',
        message: INVALID_INPUT,
        details: [{ field: range.refused, message: range.message }],
      };

      return refusal(body, 400);
    }),
  );

  return asked;
}

/**
 * Picks a local calendar day in one of the two date fields.
 *
 * A native date control's value is handed over as a whole rather than typed key by key, which is
 * what the picker itself does; an empty day clears the bound, because a date nobody filled in is
 * not a filter.
 */
function pickDay(label: string, day: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value: day } });
}

/** Fills in every filter of `specs/04`, one control at a time. */
async function applyAllFilters(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(NAME_FIELD), NAME_FRAGMENT);
  await user.type(screen.getByLabelText(VENUE_FIELD), VENUE_FRAGMENT);
  await user.selectOptions(screen.getByLabelText(CATEGORY_FIELD), CATEGORY);
  pickDay(DATE_FROM_FIELD, FIRST_DAY);
  pickDay(DATE_TO_FIELD, SECOND_DAY);
  await user.type(screen.getByLabelText(MIN_PRICE_FIELD), LOWER_PRICE);
  await user.type(screen.getByLabelText(MAX_PRICE_FIELD), HIGHER_PRICE);
}

/** Fills in the three filters the subset case supplies, leaving the other four fields alone. */
async function applySomeFilters(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(NAME_FIELD), NAME_FRAGMENT);
  await user.selectOptions(screen.getByLabelText(CATEGORY_FIELD), CATEGORY);
  await user.type(screen.getByLabelText(MIN_PRICE_FIELD), LOWER_PRICE);
}

/** Empties every filter again, which is what returns the page to the plain list. */
async function clearAllFilters(user: ReturnType<typeof userEvent.setup>) {
  await user.clear(screen.getByLabelText(NAME_FIELD));
  await user.clear(screen.getByLabelText(VENUE_FIELD));
  await user.selectOptions(screen.getByLabelText(CATEGORY_FIELD), NO_CATEGORY);
  pickDay(DATE_FROM_FIELD, '');
  pickDay(DATE_TO_FIELD, '');
  await user.clear(screen.getByLabelText(MIN_PRICE_FIELD));
  await user.clear(screen.getByLabelText(MAX_PRICE_FIELD));
}

/** Every filter of `specs/04` at once, as the parameters the page has to send them as. */
function allFilters(): Record<string, string> {
  return {
    name: NAME_FRAGMENT,
    venue: VENUE_FRAGMENT,
    category: CATEGORY,
    dateFrom: dayBounds(FIRST_DAY).from,
    dateTo: dayBounds(SECOND_DAY).to,
    minPrice: LOWER_PRICE,
    maxPrice: HIGHER_PRICE,
  };
}

/** Renders the dashboard as the route mounts it: with a session, inside the router. */
function renderDashboard() {
  storeSession(TEST_SESSION);

  return renderWithProviders(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  );
}

describe('DashboardPage', () => {
  it('says what is loading and shows placeholder cards', async () => {
    const release = holdEvents();
    renderDashboard();

    expect(screen.getByRole('status')).toHaveTextContent(LOADING_LABEL);
    expect(screen.getAllByTestId(PLACEHOLDER_CARD).length).toBeGreaterThan(1);
    expect(screen.queryByText(EMPTY_TITLE)).not.toBeInTheDocument();

    release();

    expect(await screen.findByRole('heading', { name: TEST_EVENT.name })).toBeVisible();
  });

  it('reads the plain upcoming list, with no filters of its own', async () => {
    const asked = answerEvents([TEST_EVENT]);
    renderDashboard();

    expect(await screen.findByRole('heading', { name: TEST_EVENT.name })).toBeVisible();

    expect(asked.length).toBeGreaterThan(0);
    expect(asked.every((url) => url === EVENTS_URL)).toBe(true);
  });

  it('lists the events the API answered, in the order it gave them', async () => {
    // Answered later-first on purpose: the API's order is part of the contract, so a page that
    // re-sorted by start date would show these the other way round.
    answerEvents([LATER, SOONER]);
    renderDashboard();

    expect(await screen.findByRole('heading', { name: LATER.name })).toBeVisible();

    const listed = screen
      .getAllByRole('heading')
      .map((heading) => heading.textContent)
      .filter((name) => name === SOONER.name || name === LATER.name);

    expect(listed).toEqual([LATER.name, SOONER.name]);
    expect(screen.queryAllByTestId(PLACEHOLDER_CARD)).toHaveLength(0);
  });

  it('shows the empty state when no upcoming event is on offer', async () => {
    answerEvents([]);
    renderDashboard();

    expect(await screen.findByText(EMPTY_TITLE)).toBeVisible();
    expect(screen.getByText(EMPTY_HINT)).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryAllByTestId(PLACEHOLDER_CARD)).toHaveLength(0);
  });

  it('sends the typed name fragment as the name parameter', async () => {
    const user = userEvent.setup();
    const asked = answerLists();
    renderDashboard();

    await user.type(screen.getByLabelText(NAME_FIELD), NAME_FRAGMENT);

    await waitFor(() => {
      expect(requestsOf(asked)).toContainEqual(searchRequest({ name: NAME_FRAGMENT }));
    });
  });

  it('sends the typed venue fragment as the venue parameter', async () => {
    const user = userEvent.setup();
    const asked = answerLists();
    renderDashboard();

    await user.type(screen.getByLabelText(VENUE_FIELD), VENUE_FRAGMENT);

    await waitFor(() => {
      expect(requestsOf(asked)).toContainEqual(searchRequest({ venue: VENUE_FRAGMENT }));
    });
  });

  it('sends the chosen category as the category parameter', async () => {
    const user = userEvent.setup();
    const asked = answerLists();
    renderDashboard();

    await user.selectOptions(screen.getByLabelText(CATEGORY_FIELD), CATEGORY);

    await waitFor(() => {
      expect(requestsOf(asked)).toContainEqual(searchRequest({ category: CATEGORY }));
    });
  });

  it('sends the opening day as dateFrom, from the start of that local day', async () => {
    const asked = answerLists();
    const { from } = dayBounds(FIRST_DAY);
    renderDashboard();

    pickDay(DATE_FROM_FIELD, FIRST_DAY);

    await waitFor(() => {
      expect(requestsOf(asked)).toContainEqual(searchRequest({ dateFrom: from }));
    });
  });

  it('sends the closing day as dateTo, through the end of that local day', async () => {
    const asked = answerLists();
    const { to } = dayBounds(SECOND_DAY);
    renderDashboard();

    pickDay(DATE_TO_FIELD, SECOND_DAY);

    await waitFor(() => {
      expect(requestsOf(asked)).toContainEqual(searchRequest({ dateTo: to }));
    });
  });

  it('sends the typed lowest price as the minPrice parameter', async () => {
    const user = userEvent.setup();
    const asked = answerLists();
    renderDashboard();

    await user.type(screen.getByLabelText(MIN_PRICE_FIELD), LOWER_PRICE);

    await waitFor(() => {
      expect(requestsOf(asked)).toContainEqual(searchRequest({ minPrice: LOWER_PRICE }));
    });
  });

  it('sends the typed highest price as the maxPrice parameter', async () => {
    const user = userEvent.setup();
    const asked = answerLists();
    renderDashboard();

    await user.type(screen.getByLabelText(MAX_PRICE_FIELD), HIGHER_PRICE);

    await waitFor(() => {
      expect(requestsOf(asked)).toContainEqual(searchRequest({ maxPrice: HIGHER_PRICE }));
    });
  });

  it('returns to the plain list with no query once every filter is cleared', async () => {
    const user = userEvent.setup();
    const asked = answerLists();
    renderDashboard();

    await applyAllFilters(user);

    await waitFor(() => {
      expect(requestsOf(asked)).toContainEqual(searchRequest(allFilters()));
    });

    await clearAllFilters(user);

    await waitFor(() => {
      expect(asked[asked.length - 1]).toBe(EVENTS_URL);
    });
  });

  it('shows a reversed date range against the bound the API named', async () => {
    const asked = refuseReversedRange({
      bounds: ['dateFrom', 'dateTo'],
      refused: 'dateTo',
      message: REVERSED_DATE_RANGE,
    });
    const reversedFrom = dayBounds(SECOND_DAY).from;
    const reversedTo = dayBounds(FIRST_DAY).to;
    renderDashboard();

    pickDay(DATE_FROM_FIELD, SECOND_DAY);
    pickDay(DATE_TO_FIELD, FIRST_DAY);

    await waitFor(() => {
      expect(requestsOf(asked)).toContainEqual(
        searchRequest({ dateFrom: reversedFrom, dateTo: reversedTo }),
      );
    });

    const refusedField = screen.getByLabelText(DATE_TO_FIELD);

    await waitFor(() => {
      expect(refusedField).toHaveAccessibleDescription(REVERSED_DATE_RANGE);
    });
    expect(refusedField).toBeInvalid();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows a reversed price range against the bound the API named', async () => {
    const user = userEvent.setup();
    const asked = refuseReversedRange({
      bounds: ['minPrice', 'maxPrice'],
      refused: 'maxPrice',
      message: REVERSED_PRICE_RANGE,
    });
    renderDashboard();

    await user.type(screen.getByLabelText(MIN_PRICE_FIELD), HIGHER_PRICE);
    await user.type(screen.getByLabelText(MAX_PRICE_FIELD), LOWER_PRICE);

    await waitFor(() => {
      expect(requestsOf(asked)).toContainEqual(
        searchRequest({ minPrice: HIGHER_PRICE, maxPrice: LOWER_PRICE }),
      );
    });

    const refusedField = screen.getByLabelText(MAX_PRICE_FIELD);

    await waitFor(() => {
      expect(refusedField).toHaveAccessibleDescription(REVERSED_PRICE_RANGE);
    });
    expect(refusedField).toBeInvalid();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('names every filter the search was made with, when it matches nothing', async () => {
    const user = userEvent.setup();
    answerSearchWithNothing();
    renderDashboard();

    await applyAllFilters(user);

    // Every keystroke asks its own question of the search, so the state has to name all seven
    // filters before what it names can be read: each retry of the wait looks at the state as it is.
    await waitFor(() => {
      const named = filterSentence(NAME_NAMED);

      for (const filter of ALL_FILTERS_NAMED) {
        expect(named).toHaveTextContent(filter);
      }
    });

    expect(screen.queryByText(EMPTY_TITLE)).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryAllByTestId(PLACEHOLDER_CARD)).toHaveLength(0);
  });

  it('leaves out the filters the visitor never supplied', async () => {
    const user = userEvent.setup();
    answerSearchWithNothing();
    renderDashboard();

    await applySomeFilters(user);

    await waitFor(() => {
      const named = filterSentence(NAME_NAMED);

      for (const filter of SUPPLIED_FILTERS_NAMED) {
        expect(named).toHaveTextContent(filter);
      }
    });

    for (const label of UNSENT_FILTER_LABELS) {
      expect(screen.queryAllByText(namesFilter(label))).toHaveLength(0);
    }
  });

  it('offers to clear the filters, and empties every field when it is pressed', async () => {
    const user = userEvent.setup();
    answerSearchWithNothing();
    renderDashboard();

    await applyAllFilters(user);

    await user.click(await screen.findByRole('button', { name: CLEAR_FILTERS }));

    for (const field of FILTER_FIELDS) {
      expect(screen.getByLabelText(field)).toHaveValue('');
    }
  });

  it('reads the plain upcoming list again once the filters are cleared', async () => {
    const user = userEvent.setup();
    const asked = answerSearchWithNothing();
    renderDashboard();

    await applyAllFilters(user);

    await user.click(await screen.findByRole('button', { name: CLEAR_FILTERS }));

    await waitFor(() => {
      expect(asked[asked.length - 1]).toBe(EVENTS_URL);
    });
    expect(await screen.findByRole('heading', { name: TEST_EVENT.name })).toBeVisible();
  });

  it('keeps the way to clear the filters off the plain empty state', async () => {
    const user = userEvent.setup();
    answerSearchWithNothing([]);
    renderDashboard();

    await user.type(screen.getByLabelText(NAME_FIELD), NAME_FRAGMENT);

    await waitFor(() => {
      expect(filterSentence(NAME_NAMED)).toBeVisible();
    });

    await user.click(screen.getByRole('button', { name: CLEAR_FILTERS }));

    expect(await screen.findByText(EMPTY_TITLE)).toBeVisible();
    expect(screen.getByText(EMPTY_HINT)).toBeVisible();
    expect(screen.queryByRole('button', { name: CLEAR_FILTERS })).not.toBeInTheDocument();
  });

  it("opens the booking modal from a card's booking control", async () => {
    const user = userEvent.setup();
    answerEvents([TEST_EVENT]);
    renderDashboard();

    await user.click(await screen.findByRole('button', { name: BOOK_CONTROL }));

    expect(screen.getByRole('dialog')).toBeVisible();
    expect(screen.getByLabelText(TICKETS_FIELD)).toHaveValue(1);
  });

  it('shows the seats the API answered with once a booking succeeds', async () => {
    const user = userEvent.setup();
    const asked = answerEventsAroundBooking();
    renderDashboard();

    expect(await screen.findByText(SEATS_BEFORE_BOOKING)).toBeVisible();

    const askedBeforeBooking = asked.length;

    await user.click(screen.getByRole('button', { name: BOOK_CONTROL }));
    await user.click(screen.getByRole('button', { name: BOOK_ACTION }));

    await waitFor(() => {
      expect(asked.length).toBeGreaterThan(askedBeforeBooking);
    });

    expect(await screen.findByText(SEATS_AFTER_BOOKING)).toBeVisible();
    expect(screen.queryByText(SEATS_COUNTED_LOCALLY)).not.toBeInTheDocument();
  });
});
