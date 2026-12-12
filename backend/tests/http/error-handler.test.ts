import express, { type Express } from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppError, ErrorCode } from '../../src/errors/app-error.js';
import { sendSuccess } from '../../src/http/envelope.js';
import { errorHandler, notFoundHandler } from '../../src/http/error-handler.js';
import { app } from '../helpers/app.js';
import { failureOf } from '../helpers/response.js';

/** A service call that rejects, so a handler can fail the way a real one does. */
function rejectingService(): Promise<never> {
  return Promise.reject(new AppError(ErrorCode.FORBIDDEN));
}

/**
 * The app the handler cases are driven through.
 *
 * `createApp()` mounts the two handlers after every route, so a route that has to fail cannot be
 * added to it afterwards. This probe stands in for the feature routers and wires the same two
 * handlers in the same order.
 */
function createProbeApp(): Express {
  const probe = express();

  probe.use(express.json());

  probe.get('/probe/insufficient-seats', () => {
    throw new AppError(ErrorCode.INSUFFICIENT_SEATS);
  });

  probe.get('/probe/invalid-input', () => {
    throw new AppError(ErrorCode.VALIDATION_ERROR, undefined, [
      { field: 'tickets', message: 'Expected a whole number of at least 1' },
    ]);
  });

  probe.get('/probe/async-failure', async () => {
    await rejectingService();
  });

  probe.get('/probe/fault', () => {
    throw new Error('connect ECONNREFUSED 127.0.0.1:5432');
  });

  probe.get('/probe/ok', (_request, response) => {
    sendSuccess(response, 'events', [{ id: 1, name: 'Jazz Night' }]);
  });

  probe.get('/probe/created', (_request, response) => {
    sendSuccess(response, 'event', { id: 1, name: 'Jazz Night' }, 201);
  });

  probe.use(notFoundHandler);
  probe.use(errorHandler);

  return probe;
}

const probeApp = createProbeApp();

describe('createApp', () => {
  it('answers an unknown route with the 404 failure envelope', async () => {
    const response = await request(app).get('/api/not-a-route');

    expect(response.status).toBe(404);
    expect(failureOf(response)).toEqual({
      success: false,
      error: { code: 'NOT_FOUND', message: expect.any(String) },
    });
  });

  it('treats a malformed JSON body as invalid input rather than a fault', async () => {
    const response = await request(app)
      .post('/api/not-a-route')
      .set('Content-Type', 'application/json')
      .send('{"name": ');

    expect(response.status).toBe(400);
    expect(failureOf(response).error.code).toBe('VALIDATION_ERROR');
  });
});

describe('sendSuccess', () => {
  it('answers with 200 and the payload named inside data', async () => {
    const response = await request(probeApp).get('/probe/ok');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: { events: [{ id: 1, name: 'Jazz Night' }] },
    });
  });

  it('uses the status the caller asks for', async () => {
    const response = await request(probeApp).get('/probe/created');

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      success: true,
      data: { event: { id: 1, name: 'Jazz Night' } },
    });
  });
});

describe('errorHandler', () => {
  // An unexpected error is logged by design; silencing the log keeps the suite output readable.
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports a thrown AppError with the status its code carries', async () => {
    const response = await request(probeApp).get('/probe/insufficient-seats');

    expect(response.status).toBe(409);
    expect(failureOf(response)).toEqual({
      success: false,
      error: { code: 'INSUFFICIENT_SEATS', message: expect.any(String) },
    });
  });

  it('reports the invalid fields of a validation error', async () => {
    const response = await request(probeApp).get('/probe/invalid-input');

    expect(response.status).toBe(400);
    expect(failureOf(response).error).toEqual({
      code: 'VALIDATION_ERROR',
      message: expect.any(String),
      details: [{ field: 'tickets', message: 'Expected a whole number of at least 1' }],
    });
  });

  it('answers a rejected promise from an async handler without a wrapper', async () => {
    const response = await request(probeApp).get('/probe/async-failure');

    expect(response.status).toBe(403);
    expect(failureOf(response).error.code).toBe('FORBIDDEN');
  });

  it('reports an unexpected error as a generic internal error', async () => {
    const response = await request(probeApp).get('/probe/fault');

    expect(response.status).toBe(500);
    expect(failureOf(response)).toEqual({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: expect.any(String) },
    });
  });

  it('never leaks the original error to the client', async () => {
    const response = await request(probeApp).get('/probe/fault');
    const failure = failureOf(response);

    expect(JSON.stringify(failure)).not.toContain('ECONNREFUSED');
    expect(JSON.stringify(failure)).not.toContain('127.0.0.1');
    expect(failure.error).not.toHaveProperty('stack');
  });

  it('logs an unexpected error so a 500 can be diagnosed', async () => {
    await request(probeApp).get('/probe/fault');

    expect(console.error).toHaveBeenCalled();
  });

  it('does not log a rule the client broke', async () => {
    await request(probeApp).get('/probe/insufficient-seats');

    expect(console.error).not.toHaveBeenCalled();
  });
});
