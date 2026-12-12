import { describe, expect, it } from 'vitest';

import { AppError, ERROR_CATALOGUE, ErrorCode } from '../../src/errors/app-error.js';
import { failureBody, successBody } from '../../src/http/envelope.js';

describe('successBody', () => {
  it('names the payload inside data', () => {
    const events = [{ id: 1, name: 'Jazz Night' }];

    expect(successBody('events', events)).toEqual({ success: true, data: { events } });
  });

  it('names a single resource after itself', () => {
    const event = { id: 1, name: 'Jazz Night' };

    expect(successBody('event', event)).toEqual({ success: true, data: { event } });
  });

  it('names an empty collection instead of sending a bare array', () => {
    const body = successBody('bookings', []);

    expect(Array.isArray(body)).toBe(false);
    expect(body).toEqual({ success: true, data: { bookings: [] } });
  });
});

describe('failureBody', () => {
  it('reports the code and the message the thrower used', () => {
    expect(failureBody(new AppError(ErrorCode.NOT_FOUND, 'No event with id 42'))).toEqual({
      success: false,
      error: { code: 'NOT_FOUND', message: 'No event with id 42' },
    });
  });

  it('falls back to the catalogue message when the thrower gave none', () => {
    const body = failureBody(new AppError(ErrorCode.FORBIDDEN));

    expect(body.error.message).toBe(ERROR_CATALOGUE.FORBIDDEN.message);
  });

  it('omits details when there are none', () => {
    const body = failureBody(new AppError(ErrorCode.INSUFFICIENT_SEATS));

    expect('details' in body.error).toBe(false);
  });

  it('passes validation details through as field and message entries', () => {
    const error = new AppError(ErrorCode.VALIDATION_ERROR, undefined, [
      { field: 'tickets', message: 'Expected a whole number of at least 1' },
      { field: 'email', message: 'Expected a valid email address' },
    ]);

    expect(failureBody(error).error.details).toEqual([
      { field: 'tickets', message: 'Expected a whole number of at least 1' },
      { field: 'email', message: 'Expected a valid email address' },
    ]);
  });
});
