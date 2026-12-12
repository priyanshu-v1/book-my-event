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
