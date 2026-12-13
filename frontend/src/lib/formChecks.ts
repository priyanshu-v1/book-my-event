/**
 * The shape checks the forms use (`specs/06`, "Business rules" 2 and "Data layer" 6).
 *
 * The client checks what the visitor typed and nothing else — a value left empty, an address shaped
 * like an email, a new password at least as long as the API asks for — so a mistake is answered on
 * the spot rather than by a round trip. Each check answers with the message to show, or `undefined`
 * when there is nothing to say, and it holds no rule of its own: what the API refuses is the API's
 * answer, and the `details` it sends always win over anything here.
 */

/** The length `specs/02` asks of a password. */
export const MINIMUM_PASSWORD_LENGTH = 8;

/**
 * An address's shape rather than its deliverability: something, an `@`, and a domain with a dot in
 * it. The API validates an address properly, so this only spares a round trip for a mistake the
 * visitor can see themselves.
 */
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * A whole number as it is typed into a field, sign included.
 *
 * The sign is part of the shape rather than an afterthought: `-1` is a whole number the visitor may
 * well type, and it is refused for being below one rather than for being spelled oddly, which is the
 * message that tells them what to change.
 */
const WHOLE_NUMBER = /^[+-]?\d+$/;

/** What a form says about a name nobody typed. */
export function checkName(name: string): string | undefined {
  return name.trim() === '' ? 'Enter your name.' : undefined;
}

/** What a form says about the email address it was given. */
export function checkEmail(email: string): string | undefined {
  const address = email.trim();

  if (address === '') {
    return 'Enter your email address.';
  }

  return EMAIL_SHAPE.test(address) ? undefined : 'That does not look like an email address.';
}

/**
 * What a form says about the password it was given.
 *
 * A sign-in checks only that something is there, because the API's answer is what decides whether it
 * is the right one; a new password is measured against the length `specs/02` asks for, passed in so
 * that one number has one definition.
 */
export function checkPassword(password: string, minimumLength?: number): string | undefined {
  if (password === '') {
    return 'Enter your password.';
  }

  if (minimumLength !== undefined && password.length < minimumLength) {
    return `Use at least ${minimumLength} characters.`;
  }

  return undefined;
}

/**
 * What a form says about the number of tickets it was given (`specs/06`, "Booking" 1 and 2).
 *
 * A count is a whole number of at least one, and the control it belongs to is bounded by the seats
 * the event has left — which is why the bound is passed in rather than held here: the seats are a
 * fact about the event the form was given, and the message names them. A count within the bound is
 * answered with nothing to say, and the API stays what refuses a seat somebody else took
 * (`INSUFFICIENT_SEATS`).
 */
export function checkTicketCount(typed: string, seatsAvailable: number): string | undefined {
  const count = typed.trim();

  if (count === '') {
    return 'Enter how many tickets you want.';
  }

  if (!WHOLE_NUMBER.test(count)) {
    return 'Enter a whole number of tickets.';
  }

  if (Number(count) < 1) {
    return 'Book at least one ticket.';
  }

  if (Number(count) > seatsAvailable) {
    return `Only ${seatsAvailable} ${seatsAvailable === 1 ? 'seat is' : 'seats are'} available.`;
  }

  return undefined;
}

/**
 * What an event form says about the code nobody typed (`specs/03-events.md`, "Create").
 *
 * The API normalises a code — trimmed and upper-cased — so this asks only that something was typed:
 * whether a code is *free* is the API's answer (`EVENT_CODE_TAKEN`), and a check here could only
 * pretend to know it.
 */
export function checkEventCode(code: string): string | undefined {
  return code.trim() === '' ? 'Enter the event code.' : undefined;
}

/** What an event form says about the name nobody typed. */
export function checkEventName(name: string): string | undefined {
  return name.trim() === '' ? 'Enter the event name.' : undefined;
}

/** What an event form says about the venue nobody typed. */
export function checkVenue(venue: string): string | undefined {
  return venue.trim() === '' ? 'Enter the venue.' : undefined;
}

/**
 * What an event form says about a start moment nobody gave.
 *
 * The control holds a moment in the viewer's own zone, and whether that moment is behind us is not
 * this check's business: `specs/03` accepts a past start date, so a date already gone is sent
 * rather than refused.
 */
export function checkStartsAt(moment: string): string | undefined {
  return moment.trim() === '' ? 'Enter the start date and time.' : undefined;
}

/** What an event form says about the ticket price it was given (`specs/03`, rule 2). */
export function checkTicketPrice(typed: string): string | undefined {
  if (typed.trim() === '') {
    return 'Enter a price.';
  }

  return Number(typed) > 0 ? undefined : 'Enter a price greater than zero.';
}

/** What a form says about a capacity that is not a whole number of at least one. */
const WHOLE_NUMBER_OF_AT_LEAST_ONE = 'Enter a whole number of at least one seat.';

/** What an event form says about the capacity it was given (`specs/03`, rule 2). */
export function checkCapacity(typed: string): string | undefined {
  if (typed.trim() === '') {
    return 'Enter the capacity.';
  }

  return isWholeNumberOfAtLeastOne(typed) ? undefined : WHOLE_NUMBER_OF_AT_LEAST_ONE;
}

/**
 * What the add-seats dialog says about the top-up it was given (`specs/06`, "Admin screens" 4).
 *
 * It is the capacity rule the other way round: a top-up raises the capacity, so what it asks for is
 * the same whole number of at least one — but nobody typing anything is a mistake of its own, since
 * the field opens empty rather than at a count the dialog chose. The capacity the answer would
 * produce is the event's own, which the dialog states beside the field rather than checking here.
 */
export function checkSeatCount(typed: string): string | undefined {
  if (typed.trim() === '') {
    return 'Enter the number of seats.';
  }

  return isWholeNumberOfAtLeastOne(typed) ? undefined : WHOLE_NUMBER_OF_AT_LEAST_ONE;
}

/** Whether a value spells a whole number of at least one, which both counts above are asked for. */
function isWholeNumberOfAtLeastOne(typed: string): boolean {
  const count = typed.trim();

  return WHOLE_NUMBER.test(count) && Number(count) >= 1;
}
