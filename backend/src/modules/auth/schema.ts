import { z } from 'zod';

import { AppError, ErrorCode } from '../../errors/app-error.js';

/**
 * The request bodies the auth endpoints accept (`specs/02-authentication.md`).
 *
 * Both schemas are strict, because `specs/00` rule 6 rejects an unexpected field rather than
 * dropping it: a client that sends `role` is told about its mistake instead of being ignored, and
 * cannot choose its own role. The email is trimmed and lower-cased here and nowhere else, which is
 * what makes the unique index refuse a duplicate whatever its casing or surrounding whitespace.
 */

const emailSchema = z.string().trim().toLowerCase().pipe(z.email());

export const registerSchema = z.strictObject({
  name: z.string().trim().min(1).max(120),
  email: emailSchema,
  password: z.string().min(8),
});

export const loginSchema = z.strictObject({
  email: emailSchema,
  password: z.string().min(1),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

/** What an unexpected field is reported as; the field name itself is the key that was refused. */
const UNKNOWN_FIELD_MESSAGE = 'This field is not accepted';

/**
 * Validates a request body, or reports every invalid field at once.
 *
 * `specs/00` rule 1 requires the input to be checked before a controller sees it, and rule 2
 * requires a rejected request to change nothing, so this runs first and throws before any work is
 * done.
 *
 * @throws {AppError} VALIDATION_ERROR, with one `details` entry per invalid field.
 */
export function parseBody<Schema extends z.ZodType>(
  schema: Schema,
  body: unknown,
): z.infer<Schema> {
  const parsed = schema.safeParse(body);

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
