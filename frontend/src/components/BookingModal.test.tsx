import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { storeSession } from '../lib/sessionStorage';
import { bookingFixture } from '../test/fixtures/bookings';
import { eventFixture } from '../test/fixtures/events';
import { bookingAnswer, bookUrl } from '../test/mocks/bookings';
import { refusal, TEST_SESSION } from '../test/mocks/handlers';
import { server } from '../test/mocks/server';
import { renderWithProviders } from '../test/renderWithProviders';
import type { Booking } from '../types/booking';
import type { Event } from '../types/event';
import { BookingModal } from './BookingModal';

/**
 * The booking modal's ticket count and its preview (`specs/06-frontend-app.md`, "Booking" 1–3 and
 * business rules 2 and 3).
 *
 * The modal asks for one thing — a whole number of tickets — so this suite is about that control and
 * the total it previews: the count opens at one, the control carries the bounds its own input
 * enforces (a whole number, at least one, and no more than the seats the event has left), the seats
 * left are stated rather than guessed at, and the total is the unit price multiplied by the count in
 * exact hundredths. A count outside those bounds is answered on the spot with the client's own
 * message and no total at all, because there is no honest number to preview; the API's own refusals
 * (`INSUFFICIENT_SEATS`, `EVENT_ALREADY_STARTED`) stay what a booking request receives, and the
 * amount a booking actually cost is the total the API returns for it.
 *
 * The write is this suite's other half, and it is read at the address the modal is supposed to call:
 * the count the visitor chose is what the request carries, a success is confirmed with the total the
 * API answered with — never with the preview, which is a courtesy — and a refusal leaves the modal
 * open with the API's own message, keeping what the visitor typed. The modal is still rendered
 * directly, so the press that opens it and the seats a booking leaves on a card belong to the
 * dashboard's suite; what the request carries, what a refusal does to the modal, and what the control
 * shows while the write is on its way belong here.
 *
 * The label the count carries, the control that sends the booking, the word the total is read by and
 * the messages a refused count shows are pinned, because a case has to find them; the modal's own
 * title, the wording between the total's label and its amount, and the words a confirmation uses are
 * not. A refusal that names no field is the modal's own message, and one naming the count is marked
 * against it — the one mistake reported once rule `lib/formRefusal.ts` follows. A count of `1.5` is
 * pinned by `lib/formChecks.test.ts`, and the arithmetic itself by `lib/money.test.ts`.
 *
 * The modal is mounted under the providers the application mounts it under, with a session stored,
 * because a booking belongs to a signed-in visitor: the API does not answer a booking on the strength
 * of the token, so no case here reads one.
 */

/** The label the ticket count carries, which is also the field a refusal names. */
const TICKETS_FIELD = 'Tickets';

/** The word the total is read by, so a case finds the preview without pinning all of its wording. */
const TOTAL_LABEL = 'Total';

/** The bound, in words, for the event the fixture builds: three seats are left. */
const THREE_SEATS_LEFT = '3 seats available.';

/** The same bound for the last seat, so a case reads the singular as well. */
const ONE_SEAT_LEFT = '1 seat is available.';

/** What the control says about a count nobody typed. */
const NO_COUNT = 'Enter how many tickets you want.';

/** What it says about a count below one. */
const BELOW_ONE = 'Book at least one ticket.';

/** What it says about a count above the seats the event has left. */
const ABOVE_BOUND = 'Only 1 seat is available.';

/** The fixture's price for one ticket, as the modal previews it. */
const ONE_TICKET_TOTAL = '₹1,250.50';

/** The same price for three tickets, which is what the preview has to state. */
const THREE_TICKET_TOTAL = '₹3,751.50';

/** A price whose float product is visibly wrong: `19.99 * 3` is `59.96999999999999`. */
const AWKWARD_PRICE = 19.99;

/** That product, as the modal has to state it. */
const AWKWARD_TOTAL = '₹59.97';

/** The control that sends the booking, pinned because a case has to press it to read the write. */
const BOOK_ACTION = 'Book tickets';

/** What the preview says for two tickets — which is not what the API answers that booking with. */
const TWO_TICKET_TOTAL = '₹2,501.00';

/** The total the API answered a booking of two tickets with, which the modal has to state. */
const ANSWERED_TOTAL = '₹2,000.00';

/** What `specs/00` sends as a validation refusal's own message; `details` carries the fields. */
const INVALID_INPUT = 'The request contains invalid input';

/** What the API answers a booking with once the seats have gone. */
const INSUFFICIENT_SEATS = 'There are not enough seats available';

/** What it says about the count it will not accept, against the field it names. */
const TICKETS_REFUSED = 'Tickets must be a whole number of at least one.';

/** Renders the modal as the dashboard mounts it: the event being booked, and what closing reports. */
function renderModal(event: Event) {
  // A booking belongs to a signed-in visitor, and the token a request carries comes from the session.
  storeSession(TEST_SESSION);

  return renderWithProviders(<BookingModal event={event} onClose={vi.fn()} />);
}

/** The control that sends the booking, found by the words it carries. */
function bookControl(): HTMLElement {
  return screen.getByRole('button', { name: BOOK_ACTION });
}

/**
 * Answers the booking of `event` with `booking`, recording the body of every request.
 *
 * The address is built from the event's own id, so a modal that booked the wrong event would send an
 * unhandled request and fail the case rather than pass on the strength of any request at all.
 */
function recordBooking(event: Event, booking: Booking) {
  const sent = vi.fn();

  server.use(
    http.post(bookUrl(event.id), async ({ request }) => {
      sent(await request.json());

      return bookingAnswer(booking, 201);
    }),
  );

  return sent;
}

/** Holds the booking open until the case lets it go, so a working control can be seen. */
function holdBooking(event: Event, booking: Booking) {
  let release = () => {};

  const held = new Promise<void>((resolve) => {
    release = resolve;
  });

  server.use(
    http.post(bookUrl(event.id), async () => {
      await held;

      return bookingAnswer(booking, 201);
    }),
  );

  return release;
}

/**
 * Whether an amount is still stated anywhere on screen.
 *
 * Read over every element rather than through one lookup, because the question a case asks is
 * whether the figure appears at all: once a booking exists, the amount it cost is the one the API
 * answered with (`specs/06`, "Booking" 4), so the preview's own figure has to be gone.
 */
function statesAmount(amount: string): boolean {
  return screen.queryAllByText((content) => content.includes(amount)).length > 0;
}

/** The ticket count, found by the label a visitor reads. */
function ticketsField(): HTMLElement {
  return screen.getByLabelText(TICKETS_FIELD);
}

/** Whether an element is the one the total is stated in, read by the word its label carries. */
function statesTotal(content: string): boolean {
  return content.includes(TOTAL_LABEL);
}

/**
 * The line that states the total, which is where a case reads the preview.
 *
 * The label and the amount are read as one element, so a case states the total a visitor sees
 * without pinning the words between the two — the label is what keeps this off any other amount the
 * modal may show, such as the unit price beside it.
 */
function totalLine(): HTMLElement {
  return screen.getByText(statesTotal);
}

/** The same line while it may not be on screen: a refused count previews no total at all. */
function queryTotalLine(): HTMLElement | null {
  return screen.queryByText(statesTotal);
}

/** Types a count into the control, replacing the one it opened with. */
async function enterCount(user: ReturnType<typeof userEvent.setup>, count: string) {
  await user.clear(ticketsField());
  await user.type(ticketsField(), count);
}

describe('BookingModal', () => {
  it('asks for a whole number of tickets, starting at one', () => {
    renderModal(eventFixture());

    const count = ticketsField();

    expect(count).toHaveValue(1);
    expect(count).toHaveAttribute('type', 'number');
    expect(count).toHaveAttribute('min', '1');
    expect(count).toHaveAttribute('step', '1');
    expect(count).toHaveAccessibleDescription(THREE_SEATS_LEFT);
    expect(totalLine()).toHaveTextContent(ONE_TICKET_TOTAL);
  });

  it('bounds the count by the seats the event has left', () => {
    const { unmount } = renderModal(eventFixture({ seatsAvailable: 3 }));

    expect(ticketsField()).toHaveAttribute('max', '3');
    unmount();

    renderModal(eventFixture({ seatsAvailable: 1 }));

    expect(ticketsField()).toHaveAttribute('max', '1');
    expect(ticketsField()).toHaveAccessibleDescription(ONE_SEAT_LEFT);
  });

  it('previews the total for the count the visitor chose', async () => {
    const user = userEvent.setup();
    renderModal(eventFixture());

    await enterCount(user, '3');

    expect(ticketsField()).toHaveValue(3);
    expect(totalLine()).toHaveTextContent(THREE_TICKET_TOTAL);
  });

  it('keeps the preview in exact hundredths', async () => {
    const user = userEvent.setup();
    renderModal(eventFixture({ ticketPrice: AWKWARD_PRICE }));

    await enterCount(user, '3');

    expect(totalLine()).toHaveTextContent(AWKWARD_TOTAL);
  });

  it('refuses more tickets than the seats the event has left', async () => {
    const user = userEvent.setup();
    renderModal(eventFixture({ seatsAvailable: 1 }));

    await enterCount(user, '2');

    expect(ticketsField()).toBeInvalid();
    expect(ticketsField()).toHaveAccessibleDescription(ABOVE_BOUND);
    expect(queryTotalLine()).not.toBeInTheDocument();

    await enterCount(user, '1');

    expect(ticketsField()).not.toBeInvalid();
    expect(totalLine()).toHaveTextContent(ONE_TICKET_TOTAL);
  });

  it('refuses a count that is not a whole number of at least one', async () => {
    const user = userEvent.setup();
    renderModal(eventFixture());

    await enterCount(user, '0');

    expect(ticketsField()).toBeInvalid();
    expect(ticketsField()).toHaveAccessibleDescription(BELOW_ONE);
    expect(queryTotalLine()).not.toBeInTheDocument();

    await user.clear(ticketsField());

    expect(ticketsField()).toBeInvalid();
    expect(ticketsField()).toHaveAccessibleDescription(NO_COUNT);
    expect(queryTotalLine()).not.toBeInTheDocument();
  });

  it('asks the API for one booking of the count the visitor chose', async () => {
    const user = userEvent.setup();
    const event = eventFixture();
    const sent = recordBooking(event, bookingFixture({ tickets: 2, totalPrice: 2501 }));
    renderModal(event);

    await enterCount(user, '2');
    await user.click(bookControl());

    await waitFor(() => {
      expect(sent).toHaveBeenCalledWith({ tickets: 2 });
    });
  });

  it('confirms the booking with the total the API answered with', async () => {
    const user = userEvent.setup();
    const event = eventFixture();
    recordBooking(event, bookingFixture({ tickets: 2, totalPrice: 2000 }));
    renderModal(event);

    await enterCount(user, '2');

    expect(totalLine()).toHaveTextContent(TWO_TICKET_TOTAL);

    await user.click(bookControl());

    const confirmed = await screen.findByRole('status');

    expect(confirmed).toHaveTextContent(ANSWERED_TOTAL);
    expect(statesAmount(TWO_TICKET_TOTAL)).toBe(false);
  });

  it("keeps the modal open with the API's message when the booking is refused", async () => {
    const user = userEvent.setup();
    const event = eventFixture();
    server.use(
      http.post(bookUrl(event.id), () =>
        refusal({ code: 'INSUFFICIENT_SEATS', message: INSUFFICIENT_SEATS }, 409),
      ),
    );
    renderModal(event);

    await enterCount(user, '2');
    await user.click(bookControl());

    expect(await screen.findByRole('alert')).toHaveTextContent(INSUFFICIENT_SEATS);
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(ticketsField()).toHaveValue(2);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('marks the count field with the message the API sent for it', async () => {
    const user = userEvent.setup();
    const event = eventFixture();
    const details = [{ field: 'tickets', message: TICKETS_REFUSED }];
    server.use(
      http.post(bookUrl(event.id), () =>
        refusal({ code: 'VALIDATION_ERROR', message: INVALID_INPUT, details }, 400),
      ),
    );
    renderModal(event);

    await enterCount(user, '2');
    await user.click(bookControl());

    await waitFor(() => {
      expect(ticketsField()).toHaveAccessibleDescription(TICKETS_REFUSED);
    });
    expect(ticketsField()).toBeInvalid();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the booking as working, so a second press cannot book twice', async () => {
    const user = userEvent.setup();
    const event = eventFixture();
    const release = holdBooking(event, bookingFixture({ tickets: 1, totalPrice: 1250.5 }));
    renderModal(event);
    const submit = bookControl();

    await user.click(submit);

    await waitFor(() => {
      expect(submit).toBeDisabled();
    });
    expect(submit).toHaveAttribute('aria-busy', 'true');

    release();

    expect(await screen.findByRole('status')).toBeVisible();
  });
});
