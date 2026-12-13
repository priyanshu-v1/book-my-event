import { describe, expect, it } from 'vitest';

import {
  checkEmail,
  checkName,
  checkPassword,
  checkTicketCount,
  MINIMUM_PASSWORD_LENGTH,
} from './formChecks';

/**
 * The shape checks the forms use (`specs/06`, "Business rules" 2 and "Data layer" 6).
 *
 * The client checks what the visitor typed and nothing else — a required field, an address shaped
 * like an email, a password at least as long as the API asks for, a whole number of tickets at least
 * one — so a mistake is answered in the form rather than by a round trip. The checks hold no rule:
 * what the API refuses is its own answer, and the `details` it sends always win over anything here.
 *
 * The ticket count is the one check that reads something beside the value it was given: the control
 * it belongs to is bounded by the seats the event has left (`specs/06`, "Booking" 2), so a count
 * beyond them is answered on the spot, while the API's `INSUFFICIENT_SEATS` stays what a request for
 * a seat somebody else took receives.
 */
describe('form checks', () => {
  it('asks for a name nobody typed', () => {
    expect(checkName('')).toBe('Enter your name.');
    expect(checkName('   ')).toBe('Enter your name.');
  });

  it('accepts a name', () => {
    expect(checkName('Ada Lovelace')).toBeUndefined();
  });

  it('asks for an email address nobody typed', () => {
    expect(checkEmail('')).toBe('Enter your email address.');
  });

  it('asks for an address shaped like one', () => {
    expect(checkEmail('not-an-address')).toBe('That does not look like an email address.');
  });

  it('accepts an address however much space it arrived with', () => {
    expect(checkEmail('  ada@bookmyevent.test  ')).toBeUndefined();
  });

  it('asks for a password nobody typed', () => {
    expect(checkPassword('')).toBe('Enter your password.');
    expect(checkPassword('', MINIMUM_PASSWORD_LENGTH)).toBe('Enter your password.');
  });

  it('asks a sign-in password only to be there', () => {
    expect(checkPassword('short')).toBeUndefined();
  });

  it('asks a new password for the length the API requires', () => {
    expect(checkPassword('1234567', MINIMUM_PASSWORD_LENGTH)).toBe('Use at least 8 characters.');
    expect(checkPassword('12345678', MINIMUM_PASSWORD_LENGTH)).toBeUndefined();
  });

  it('asks for a number of tickets nobody typed', () => {
    expect(checkTicketCount('', 3)).toBe('Enter how many tickets you want.');
    expect(checkTicketCount('   ', 3)).toBe('Enter how many tickets you want.');
  });

  it('asks for a whole number of tickets', () => {
    expect(checkTicketCount('1.5', 3)).toBe('Enter a whole number of tickets.');
    expect(checkTicketCount('two', 3)).toBe('Enter a whole number of tickets.');
  });

  it('asks for at least one ticket', () => {
    expect(checkTicketCount('0', 3)).toBe('Book at least one ticket.');
    expect(checkTicketCount('-1', 3)).toBe('Book at least one ticket.');
  });

  it('asks for no more tickets than the seats the event has left', () => {
    expect(checkTicketCount('4', 3)).toBe('Only 3 seats are available.');
    expect(checkTicketCount('2', 1)).toBe('Only 1 seat is available.');
  });

  it('accepts a whole number of tickets within the seats left', () => {
    expect(checkTicketCount('1', 3)).toBeUndefined();
    expect(checkTicketCount('3', 3)).toBeUndefined();
    expect(checkTicketCount(' 2 ', 3)).toBeUndefined();
  });
});
