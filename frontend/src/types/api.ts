/**
 * The response envelope every endpoint answers with (`specs/00`, "API conventions").
 *
 * Success and failure wear one shape, so a caller unwraps an answer the same way wherever it came
 * from: the payload lives inside `data` — always under a name, so a collection is never a bare array
 * — and a failure names a stable `code` a screen can branch on, a `message` that is safe to show,
 * and the `details` of a validation refusal that says which field was refused.
 */

/** One invalid field, as the API reports it in `details`. */
export interface ApiErrorDetail {
  readonly field: string;
  readonly message: string;
}

/** Every code `specs/00` documents, which is every code a screen may branch on. */
export const API_ERROR_CODES = [
  'VALIDATION_ERROR',
  'UNAUTHENTICATED',
  'INVALID_CREDENTIALS',
  'FORBIDDEN',
  'NOT_FOUND',
  'EMAIL_ALREADY_REGISTERED',
  'EVENT_CODE_TAKEN',
  'EVENT_CANCELLED',
  'EVENT_ALREADY_STARTED',
  'INSUFFICIENT_SEATS',
  'BOOKING_ALREADY_CANCELLED',
  'INTERNAL_ERROR',
] as const;

/**
 * The failures the client reports itself, which no endpoint answers with: a request that never
 * reached the API, and an answer that is not the envelope. They are reported in the same shape as
 * the API's own failures, so a screen shows one message with one retry and never has to ask which
 * kind of failure it was holding.
 */
export const CLIENT_ERROR_CODES = ['NETWORK_ERROR', 'UNEXPECTED_RESPONSE'] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number] | (typeof CLIENT_ERROR_CODES)[number];

/** What a failed response carries. */
export interface ApiErrorBody {
  readonly code: ApiErrorCode;
  readonly message: string;
  readonly details?: readonly ApiErrorDetail[];
}

/** A successful response, whose payload is the named value inside `data`. */
export interface ApiSuccess<Data> {
  readonly success: true;
  readonly data: Data;
}

/** A failed response. */
export interface ApiFailure {
  readonly success: false;
  readonly error: ApiErrorBody;
}
