import { Router } from 'express';

import { login, register } from './controller.js';

/**
 * The auth routes, mounted at `/api/auth` (`specs/02-authentication.md`).
 *
 * Both endpoints are public: registering and logging in is how a caller gets an identity in the
 * first place.
 */
export const authRouter = Router();

authRouter.post('/register', register);
authRouter.post('/login', login);
