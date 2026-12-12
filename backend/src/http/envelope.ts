import type { Response } from 'express';

import type { AppError, ErrorCode, ErrorDetailsEntry } from '../errors/app-error.js';

/**
 * The one response shape every endpoint uses (`specs/00`).
 *
 * Success puts the payload in `data` — under a name, so a collection is never a bare array, or as
 * the several values an endpoint answers with — and failure reports a stable code with a message
 * that is safe to show. `meta` stays reserved for pagination, which the assessment does not require.
 */

export interface SuccessBody<Data> {
  readonly success: true;
  readonly data: Data;
}

export interface FailureBody {
  readonly success: false;
  readonly error: {
    readonly code: ErrorCode;
    readonly message: string;
    readonly details?: readonly ErrorDetailsEntry[];
  };
}

/** The success envelope for `payload`, named inside `data`. */
export function successBody<Payload>(
  name: string,
  payload: Payload,
): SuccessBody<Record<string, Payload>> {
  return { success: true, data: { [name]: payload } };
}

/** The failure envelope for `error`; `details` is left out entirely when there are none. */
export function failureBody(error: AppError): FailureBody {
  const { code, message, details } = error;

  return {
    success: false,
    error: details ? { code, message, details } : { code, message },
  };
}

/**
 * Sends a success response in the shared envelope.
 *
 * Controllers call this rather than `res.json`, so the shape is decided in one place; `status` is
 * 201 for a resource that has just been created.
 */
export function sendSuccess<Payload>(
  response: Response,
  name: string,
  payload: Payload,
  status = 200,
): void {
  response.status(status).json(successBody(name, payload));
}

/**
 * Sends a success response whose `data` carries more than one named value.
 *
 * `sendSuccess` names a single payload, which is what most endpoints answer with; a login answers
 * with the token and the user it belongs to, so both values are put into `data` through here and
 * the envelope keeps one definition.
 */
export function sendSuccessData<Data extends object>(
  response: Response,
  data: Data,
  status = 200,
): void {
  const body: SuccessBody<Data> = { success: true, data };

  response.status(status).json(body);
}
