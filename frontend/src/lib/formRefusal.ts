import { ApiError } from '../api/client';

/**
 * How a form reads a failure (`specs/06`, "Feedback and states").
 *
 * A form shows what the API refused in two places: a `details` entry beside the field it names, so
 * the visitor reads the message next to the value it is about, and a refusal that names no field as
 * the form's own message. Which fields a form may mark is that form's own answer, so it hands over
 * the names it has a place for — typed from the form, so a name it does not have is a compile error
 * rather than a message nobody would see — and a detail naming anything else becomes the form's
 * message instead of being lost, which is what a refusal about the whole request looks like here.
 *
 * Anything that is not the API's answer is reported as a plain failure rather than dressed up as a
 * refusal, because a fault in the client must not tell the visitor to correct input the API never
 * saw — and it is logged, so it is not lost either.
 */

/** What a form says when the trouble is not something the API described. */
export const UNEXPECTED_FAILURE = 'Something went wrong. Please try again.';

/** The message a field is showing, keyed by the field it belongs to. */
export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

/** What a refusal turned out to be: the fields it named, and what it says about the form itself. */
export interface Refusal<Field extends string> {
  fields: FieldErrors<Field>;
  message: string | null;
}

/**
 * Reads one failure the way a form shows it.
 *
 * The answer carries the fields the refusal named and, only when it named none of them, the API's
 * message for the form to show as its own, so one mistake is reported once rather than twice.
 */
export function refusalOf<Field extends string>(
  error: unknown,
  fields: readonly Field[],
): Refusal<Field> {
  if (!(error instanceof ApiError)) {
    console.error(error);

    return { fields: {}, message: UNEXPECTED_FAILURE };
  }

  const refused: FieldErrors<Field> = {};

  for (const detail of error.details ?? []) {
    const field = fields.find((known) => known === detail.field);

    if (field !== undefined) {
      refused[field] = detail.message;
    }
  }

  return { fields: refused, message: Object.keys(refused).length > 0 ? null : error.message };
}
