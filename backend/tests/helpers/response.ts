import request from 'supertest';
import { expect } from 'vitest';

import type { FailureBody } from '../../src/http/envelope.js';

/**
 * Assertions for the response envelope.
 *
 * Supertest types the parsed body as `any`, so the envelope is read through one typed accessor,
 * and `anyString` does the same for the placeholder a message is asserted against: Vitest types
 * `expect.any` as `any`, which the type-aware lint rules reject once it sits in an object literal
 * whose shape is known.
 */

/** The failure envelope a response carries. */
export function failureOf(response: request.Response): FailureBody {
  return response.body as FailureBody;
}

/** The fields a validation failure names, which is how a client learns what to fix. */
export function invalidFieldsOf(response: request.Response): readonly string[] {
  return (failureOf(response).error.details ?? []).map((entry) => entry.field);
}

/**
 * The `data` object of a success envelope, typed by the caller's own response shape.
 *
 * A suite states the fields it is about — `dataOf<{ user: PublicUser }>(response).user` — so no
 * assertion has to read the untyped body Supertest hands back.
 */
export function dataOf<Shape>(response: request.Response): Shape {
  return (response.body as { data: Shape }).data;
}

/** `expect.any(String)`, typed as the string it stands for. */
export const anyString = expect.any(String) as string;
