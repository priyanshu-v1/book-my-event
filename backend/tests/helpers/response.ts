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

/** `expect.any(String)`, typed as the string it stands for. */
export const anyString = expect.any(String) as string;
