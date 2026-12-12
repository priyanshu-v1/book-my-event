import { readStoredSession } from '../lib/sessionStorage';
import type {
  ApiErrorBody,
  ApiErrorCode,
  ApiErrorDetail,
  ApiFailure,
  ApiSuccess,
} from '../types/api';

/**
 * The one module that makes a request to the API (`specs/06`, "Data layer").
 *
 * It builds the address from the configured base URL, carries the session's token, unwraps the
 * envelope and reports a failure as one `ApiError`. An endpoint is therefore a typed call in a
 * resource module, and no screen knows a URL, reads a status code or parses a response.
 *
 * The client also knows which refusal ends a session: a `401` that answered a request carrying the
 * token, and only that. It does not own the session, so it tells whoever registered with
 * `onUnauthenticated` and they answer for it. A `403` never does — a permission is not a session
 * problem — and neither does a `401` that answered a request carrying no token, which is what keeps
 * a refused sign-in from clearing a session that is still good.
 */

/** One failure, whichever side reported it. */
export class ApiError extends Error {
  readonly code: ApiErrorCode;
  /** The HTTP status that reported it, or `null` when the request never reached the API. */
  readonly status: number | null;
  readonly details?: readonly ApiErrorDetail[];

  constructor(body: ApiErrorBody, status: number | null) {
    super(body.message);

    this.name = 'ApiError';
    this.code = body.code;
    this.status = status;
    this.details = body.details;
  }
}

/** What the client reports when no endpoint answered it. */
const NETWORK_ERROR: ApiErrorBody = {
  code: 'NETWORK_ERROR',
  message: 'We could not reach the server. Please try again.',
};

/** What the client reports when something answered, but not with the envelope. */
const UNEXPECTED_RESPONSE: ApiErrorBody = {
  code: 'UNEXPECTED_RESPONSE',
  message: 'The server answered in a way the app could not read.',
};

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** The body to send as JSON; a request with none carries no `Content-Type`. */
  body?: unknown;
  /**
   * False for an endpoint that is public (`specs/02`), which is also what keeps a `401` it answers
   * from being read as the token of a session that has ended.
   */
  attachToken?: boolean;
}

type UnauthenticatedListener = () => void;

const listeners = new Set<UnauthenticatedListener>();

/**
 * Registers what happens when the API refuses the token a request carried.
 *
 * It returns the function that removes the listener again, which is what the session calls when the
 * provider that registered it goes away.
 */
export function onUnauthenticated(listener: UnauthenticatedListener): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

/** Sends one request and answers the payload inside `data`. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, attachToken = true } = options;
  const token = attachToken ? readStoredSession()?.token : undefined;
  const response = await send(apiUrl(path), method, body, token);

  if (token && response.status === 401) {
    listeners.forEach((listener) => listener());
  }

  return readEnvelope<T>(response);
}

/** The address of a path, from the configured base URL however it is spelled. */
function apiUrl(path: string): string {
  const base = import.meta.env.VITE_API_BASE_URL.replace(/\/+$/, '');
  const trail = path.startsWith('/') ? path : `/${path}`;

  return `${base}${trail}`;
}

async function send(
  url: string,
  method: string,
  body: unknown,
  token: string | undefined,
): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const payload = body === undefined ? undefined : JSON.stringify(body);

  try {
    return await fetch(url, { method, headers, body: payload });
  } catch {
    // The request never reached the API, and a screen can say so with the same retry as any other.
    throw new ApiError(NETWORK_ERROR, null);
  }
}

/** The payload of a response whose body is the envelope, or the failure it reported. */
async function readEnvelope<T>(response: Response): Promise<T> {
  const body = await readBody(response);

  if (isFailure(body)) {
    throw new ApiError(body.error, response.status);
  }

  if (isSuccess(body)) {
    return body.data as T;
  }

  throw new ApiError(UNEXPECTED_RESPONSE, response.status);
}

async function readBody(response: Response): Promise<unknown> {
  try {
    const body: unknown = await response.json();

    return body;
  } catch {
    return null;
  }
}

function isSuccess(value: unknown): value is ApiSuccess<unknown> {
  return successFlag(value) === true;
}

function isFailure(value: unknown): value is ApiFailure {
  if (successFlag(value) !== false) {
    return false;
  }

  const error = (value as { error?: unknown }).error;

  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const { code, message } = error as { code?: unknown; message?: unknown };

  return typeof code === 'string' && typeof message === 'string';
}

function successFlag(value: unknown): unknown {
  return typeof value === 'object' && value !== null
    ? (value as { success?: unknown }).success
    : undefined;
}
