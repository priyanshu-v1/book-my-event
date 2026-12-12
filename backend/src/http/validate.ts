import { z } from 'zod';

import { AppError, ErrorCode } from '../errors/app-error.js';

/**
 * Validation of request input (`specs/00` rule 1).
 *
 * Every endpoint checks its input with this before a controller sees it, so the failure is built in
 * one place — 400 `VALIDATION_ERROR` with one `details` entry per invalid field — and rule 2 holds
 * because a rejected request never reaches the code that would change anything.
 *
 * It is a function rather than a middleware because the caller needs the parsed value, typed by the
 * schema it handed over: `request.body` is untyped, so a middleware would have to pass the result
 * back through a cast or a side channel. A function also serves every source — body, query, path
 * parameters — without needing a variant per source.
 */

/** What an unexpected field is reported as; the field name itself is the key that was refused. */
const UNKNOWN_FIELD_MESSAGE = 'This field is not accepted';

/**
 * Validates `input` against `schema` and returns the parsed value.
 *
 * A strict object reports the keys it refuses in one issue, so each becomes its own `details` entry
 * and a client is told which field to remove rather than that the object was wrong.
 *
 * @throws {AppError} VALIDATION_ERROR, with one `details` entry per invalid field.
 */
export function validate<Schema extends z.ZodType>(
  schema: Schema,
  input: unknown,
): z.infer<Schema> {
  const parsed = schema.safeParse(input);

  if (!parsed.success) {
    throw new AppError(
      ErrorCode.VALIDATION_ERROR,
      undefined,
      parsed.error.issues.flatMap((issue) =>
        issue.code === 'unrecognized_keys'
          ? issue.keys.map((key) => ({ field: key, message: UNKNOWN_FIELD_MESSAGE }))
          : [{ field: issue.path.join('.'), message: issue.message }],
      ),
    );
  }

  return parsed.data;
}
