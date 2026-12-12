import { describe, expect, it } from 'vitest';

import { AppError, ERROR_CATALOGUE, ErrorCode } from '../../src/errors/app-error.js';

/** The catalogue exactly as `specs/00-system-overview.md` documents it. */
const DOCUMENTED_STATUSES: Readonly<Record<ErrorCode, number>> = {
  VALIDATION_ERROR: 400,
  UNAUTHENTICATED: 401,
  INVALID_CREDENTIALS: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  EMAIL_ALREADY_REGISTERED: 409,
  EVENT_CODE_TAKEN: 409,
  EVENT_CANCELLED: 409,
  EVENT_ALREADY_STARTED: 409,
  INSUFFICIENT_SEATS: 409,
  BOOKING_ALREADY_CANCELLED: 409,
  INTERNAL_ERROR: 500,
};

describe('error catalogue', () => {
  it('holds exactly the codes the spec documents', () => {
    expect(Object.keys(ERROR_CATALOGUE).sort()).toEqual(Object.keys(DOCUMENTED_STATUSES).sort());
  });

  it('reports every code with the status the spec documents', () => {
    for (const code of Object.keys(DOCUMENTED_STATUSES) as ErrorCode[]) {
      expect(ERROR_CATALOGUE[code].status).toBe(DOCUMENTED_STATUSES[code]);
    }
  });

  it('spells every code the way the spec does', () => {
    for (const [name, value] of Object.entries(ErrorCode)) {
      expect(value).toBe(name);
    }
  });

  it('gives every code a message the UI can show', () => {
    for (const definition of Object.values(ERROR_CATALOGUE)) {
      expect(definition.message.trim().length).toBeGreaterThan(0);
    }
  });
});

describe('AppError', () => {
  it('is an error carrying its code, status and catalogue message', () => {
    const error = new AppError(ErrorCode.INSUFFICIENT_SEATS);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('AppError');
    expect(error.code).toBe('INSUFFICIENT_SEATS');
    expect(error.status).toBe(409);
    expect(error.message).toBe(ERROR_CATALOGUE.INSUFFICIENT_SEATS.message);
  });

  it('keeps the status the code carries whatever the message says', () => {
    const error = new AppError(ErrorCode.NOT_FOUND, 'No event with id 42');

    expect(error.message).toBe('No event with id 42');
    expect(error.status).toBe(404);
  });

  it('carries the invalid fields a validation error reports', () => {
    const details = [{ field: 'tickets', message: 'Expected a whole number of at least 1' }];

    expect(new AppError(ErrorCode.VALIDATION_ERROR, undefined, details).details).toEqual(details);
  });

  it('reports no details when the thrower gave none', () => {
    expect(new AppError(ErrorCode.FORBIDDEN).details).toBeUndefined();
  });
});
