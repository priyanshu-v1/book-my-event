import type { NextFunction, Request, Response } from 'express';

import { AppError, ErrorCode } from '../errors/app-error.js';
import { failureBody } from './envelope.js';

/**
 * The two handlers that finish every request the routers did not.
 *
 * They are mounted last, so a route nothing matched becomes the failure envelope and every error
 * raised before them becomes a response in one place. Express 5 forwards a rejected promise from
 * an async handler on its own, so no handler needs a try/catch or a wrapper.
 */

/** Answers a route no router matched. */
export function notFoundHandler(_request: Request, response: Response): void {
  sendFailure(response, new AppError(ErrorCode.NOT_FOUND, 'This route does not exist'));
}

/**
 * The only place an error becomes a response.
 *
 * An `AppError` is reported with the status its code carries. Anything else is a fault of our own:
 * it is logged so it can be diagnosed, and the client is told only that something went wrong,
 * never what — no stack trace, no database message. Express recognises an error handler by its
 * four parameters, which is why the request it never reads stays in the signature.
 */
export function errorHandler(
  error: unknown,
  _request: Request,
  response: Response,
  next: NextFunction,
): void {
  // A response that already started cannot be replaced; Express closes the connection instead.
  if (response.headersSent) {
    next(error);
    return;
  }

  const failure = asAppError(error);

  if (failure.code === ErrorCode.INTERNAL_ERROR) {
    console.error(error);
  }

  sendFailure(response, failure);
}

/** Sends the failure envelope with the status the error's code carries. */
function sendFailure(response: Response, failure: AppError): void {
  response.status(failure.status).json(failureBody(failure));
}

/** The error as the envelope understands it: what was thrown, or a fault of our own. */
function asAppError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  // `express.json()` reports a body it could not parse with a 4xx status of its own, which makes it
  // bad input from the client rather than a fault on our side.
  if (isRejectedInput(error)) {
    return new AppError(ErrorCode.VALIDATION_ERROR, 'The request body is not valid JSON');
  }

  return new AppError(ErrorCode.INTERNAL_ERROR);
}

/** Whether `error` carries a 4xx status, the way Express and `body-parser` mark rejected input. */
function isRejectedInput(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('status' in error)) {
    return false;
  }

  const { status } = error;

  return typeof status === 'number' && status >= 400 && status < 500;
}
