import type { Request, Response } from 'express';

import { sendSuccess, sendSuccessData } from '../../http/envelope.js';
import { validate } from '../../http/validate.js';
import { loginSchema, registerSchema } from './schema.js';
import { loginUser, registerUser } from './service.js';

/**
 * The two auth endpoints (`specs/02-authentication.md`).
 *
 * A controller validates the request, calls one service function and answers in the shared
 * envelope; no rule lives here. A handler may be async and let its promise reject — Express 5
 * forwards that to the error handler on its own, so nothing needs a wrapper.
 */

/** `POST /api/auth/register` — creates the account and answers 201 with it. */
export async function register(request: Request, response: Response): Promise<void> {
  const user = await registerUser(validate(registerSchema, request.body));

  sendSuccess(response, 'user', user, 201);
}

/** `POST /api/auth/login` — answers the token together with the user it belongs to. */
export async function login(request: Request, response: Response): Promise<void> {
  const session = await loginUser(validate(loginSchema, request.body));

  sendSuccessData(response, session);
}
