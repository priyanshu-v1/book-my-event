import request from 'supertest';

import type { FailureBody } from '../../src/http/envelope.js';

/**
 * The failure envelope a response carries.
 *
 * Supertest types the parsed body as `any`, so reading it through one typed accessor keeps the
 * envelope assertions type-safe instead of scattering casts through every suite.
 */
export function failureOf(response: request.Response): FailureBody {
  return response.body as FailureBody;
}
