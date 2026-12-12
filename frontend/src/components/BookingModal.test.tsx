import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { eventFixture } from '../test/fixtures/events';
import { renderWithProviders } from '../test/renderWithProviders';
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
 * Nothing here makes a request. The modal is rendered directly — the way the dashboard will mount it
 * once a card's booking control is pressed — so what is pinned is the control and the preview, and
 * not the write: the request, the refusal that leaves the modal open with what the visitor typed, and
 * the seats a successful booking leaves behind belong to the tasks that own them, as do the press
 * that opens the modal and the modal's own title. The label the count carries, the word the total is
 * read by and the messages a refused count shows are pinned, because a case has to find them; the
 * words between the total's label and its amount are not. A count of `1.5` is pinned by
 * `lib/formChecks.test.ts`, and the arithmetic itself by `lib/money.test.ts`.
 *
 * The modal is mounted under the providers the application mounts it under, because the write that
 * follows reads the session and the cache; no case here reads either.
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

/** Renders the modal as the dashboard will: the event being booked, and what closing reports. */
function renderModal(event: Event) {
  return renderWithProviders(<BookingModal event={event} onClose={vi.fn()} />);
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
});
