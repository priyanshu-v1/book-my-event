import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { storeSession } from '../lib/sessionStorage';
import { refusal, TEST_API_BASE_URL, TEST_EVENT, TEST_SESSION } from '../test/mocks/handlers';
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
 * Deliberately not pinned here: what the list shows behind a refused filter, a fragment of
 * whitespace on its own, and the error state, which no suite reaches yet. The card's own fields
 * belong to `EventCard.test.tsx`.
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

/**
 * The test id a placeholder card carries. A placeholder says nothing itself, so it has no role a
 * case could ask for — the same reason `Skeleton.test.tsx` asks for one by test id.
 */
const PLACEHOLDER_CARD = 'event-card-placeholder';

/** A day, so a case's two events sit plainly on either side of one another. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** One event, as `data.events` reports it, with the fields a case is about overridden. */
function eventFixture(overrides: Partial<Event> = {}): Event {
  return { ...TEST_EVENT, ...overrides };
}

/** An instant `days` from now. */
function inDays(days: number): string {
  return new Date(Date.now() + days * DAY_MS).toISOString();
}

/** The sooner of the two events a case lists. */
const SOONER = eventFixture({ startsAt: inDays(30) });

/** The later one, which the API would list second. */
const LATER = eventFixture({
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
});
