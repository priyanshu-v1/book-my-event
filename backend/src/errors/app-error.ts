/**
 * The error vocabulary of the API.
 *
 * Every failure the API reports carries one of these codes, and the code decides the HTTP status
 * (`specs/00`). Keeping both here means a service states the problem —
 * `throw new AppError(ErrorCode.EVENT_CANCELLED)` — while the transport is settled in one place
 * instead of at every endpoint.
 */

export const ErrorCode = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  EMAIL_ALREADY_REGISTERED: 'EMAIL_ALREADY_REGISTERED',
  EVENT_CODE_TAKEN: 'EVENT_CODE_TAKEN',
  EVENT_CANCELLED: 'EVENT_CANCELLED',
  EVENT_ALREADY_STARTED: 'EVENT_ALREADY_STARTED',
  INSUFFICIENT_SEATS: 'INSUFFICIENT_SEATS',
  BOOKING_ALREADY_CANCELLED: 'BOOKING_ALREADY_CANCELLED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

/** One invalid field, as `details` reports it. */
export interface ErrorDetailsEntry {
  readonly field: string;
  readonly message: string;
}

export interface ErrorDefinition {
  /** The HTTP status the code is reported with. */
  readonly status: number;
  /** The message used when the thrower has nothing more specific to say. */
  readonly message: string;
}

/** Every code with its status and default message, as `specs/00` documents them. */
export const ERROR_CATALOGUE = {
  VALIDATION_ERROR: { status: 400, message: 'The request contains invalid input' },
  UNAUTHENTICATED: { status: 401, message: 'Authentication is required' },
  INVALID_CREDENTIALS: { status: 401, message: 'The email or password is incorrect' },
  FORBIDDEN: { status: 403, message: 'You are not allowed to perform this action' },
  NOT_FOUND: { status: 404, message: 'The requested resource was not found' },
  EMAIL_ALREADY_REGISTERED: { status: 409, message: 'That email address is already registered' },
  EVENT_CODE_TAKEN: { status: 409, message: 'An event with that code already exists' },
  EVENT_CANCELLED: { status: 409, message: 'This event has been cancelled' },
  EVENT_ALREADY_STARTED: { status: 409, message: 'This event has already started' },
  INSUFFICIENT_SEATS: { status: 409, message: 'There are not enough seats available' },
  BOOKING_ALREADY_CANCELLED: { status: 409, message: 'This booking is already cancelled' },
  INTERNAL_ERROR: { status: 500, message: 'Something went wrong' },
} as const satisfies Record<ErrorCode, ErrorDefinition>;

/**
 * A failure the API reports on purpose.
 *
 * A service throws this instead of choosing a status code, so a rule lives next to the code it
 * violates. The message is shown to the user, which is why its default comes from the catalogue
 * rather than from a thrown error, and `details` lists the invalid fields of a validation failure.
 */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details?: readonly ErrorDetailsEntry[];

  constructor(code: ErrorCode, message?: string, details?: readonly ErrorDetailsEntry[]) {
    const definition = ERROR_CATALOGUE[code];

    super(message ?? definition.message);

    this.name = 'AppError';
    this.code = code;
    this.status = definition.status;
    this.details = details;
  }
}
