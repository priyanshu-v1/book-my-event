import { describe, expect, it } from 'vitest';

import { checkEmail, checkName, checkPassword, MINIMUM_PASSWORD_LENGTH } from './formChecks';

/**
 * The shape checks the forms use (`specs/06`, "Business rules" 2 and "Data layer" 6).
 *
 * The client checks what the visitor typed and nothing else — a required field, an address shaped
 * like an email, a password at least as long as the API asks for — so a mistake is answered in the
 * form rather than by a round trip. The checks hold no rule: what the API refuses is its own
 * answer, and the `details` it sends always win over anything here.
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
});
