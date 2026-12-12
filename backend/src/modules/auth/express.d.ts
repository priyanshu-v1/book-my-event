import type { AuthUser } from './token.js';

/**
 * The caller a guarded route sees on its request.
 *
 * `authenticate` puts the caller here and a guarded route reads it, so the field belongs to the
 * request the Express types describe rather than to a type of ours. It sits in a declaration file
 * because augmenting a global namespace declares a type and adds no code: nothing imports this file,
 * and being part of the program is what makes the augmentation apply.
 */
declare global {
  namespace Express {
    interface Request {
      /** The caller `authenticate` identified; set only on a guarded route. */
      user?: AuthUser;
    }
  }
}
