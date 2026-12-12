import type { Response } from 'express';

import type { AppError, ErrorCode, ErrorDetailsEntry } from '../errors/app-error.js';

/**
 * The one response shape every endpoint uses (`specs/00`).
 *
 * Success wraps the payload in `data` under a name — a collection is always named, never a bare
 * array — and failure reports a stable code with a message that is safe to show. `meta` stays
 * reserved for pagination, which the assessment does not require.
 */

export interface SuccessBody<Payload> {
  readonly success: true;
  readonly data: Record<string, Payload>;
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
export function successBody<Payload>(name: string, payload: Payload): SuccessBody<Payload> {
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
