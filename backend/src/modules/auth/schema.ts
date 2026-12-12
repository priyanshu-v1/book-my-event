import { z } from 'zod';

/**
 * The request bodies the auth endpoints accept (`specs/02-authentication.md`).
 *
 * Both schemas are strict, because `specs/00` rule 6 rejects an unexpected field rather than
 * dropping it: a client that sends `role` is told about its mistake instead of being ignored, and
 * cannot choose its own role. The email is trimmed and lower-cased here and nowhere else, which is
 * what makes the unique index refuse a duplicate whatever its casing or surrounding whitespace.
 * `validate` turns anything these refuse into the 400 `specs/00` describes.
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
