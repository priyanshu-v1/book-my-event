import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { ApiError } from '../api/client';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Notice } from '../components/Notice';
import { TextInput } from '../components/TextInput';
import { useAuth } from '../context/authContext';
import { cn } from '../lib/cn';
import { checkEmail, checkPassword } from '../lib/formChecks';
import { FOCUS_RING } from '../lib/focusRing';

/** Where signing in lands when no guard interrupted a visit. */
const DASHBOARD = '/';

/** What the form says when the trouble is not something the API described. */
const UNEXPECTED_FAILURE = 'Something went wrong. Please try again.';

/** What the visitor has typed so far. */
interface Credentials {
  email: string;
  password: string;
}

/** The message a field is showing, keyed by the field it belongs to. */
type FieldErrors = Partial<Record<keyof Credentials, string>>;

/** What a refusal turned out to be: the fields it named, and what it says about the form itself. */
interface Refusal {
  fields: FieldErrors;
  message: string | null;
}

/** The route a guard interrupted for this visit, when its redirect carried one. */
function destinationOf(state: unknown): string {
  if (typeof state !== 'object' || state === null) {
    return DASHBOARD;
  }

  const { from } = state as { from?: unknown };

  return typeof from === 'string' ? from : DASHBOARD;
}

/**
 * Reads one failure the way this form shows it (`specs/06`, "Feedback and states").
 *
 * A `details` entry belongs beside the field it names, so the visitor reads the API's message
 * next to the value it is about; a refusal that names no field is the form's own message. Anything
 * that is not the API's answer is reported as a plain failure — a fault in the client must not be
 * dressed up as a refusal — and is logged, so it is not lost either.
 */
function refusalOf(error: unknown): Refusal {
  if (!(error instanceof ApiError)) {
    console.error(error);

    return { fields: {}, message: UNEXPECTED_FAILURE };
  }

  const fields: FieldErrors = {};

  for (const detail of error.details ?? []) {
    if (detail.field === 'email' || detail.field === 'password') {
      fields[detail.field] = detail.message;
    }
  }

  return { fields, message: Object.keys(fields).length > 0 ? null : error.message };
}

/**
 * The login screen (`specs/06`, "Screens and routes", "Session" and "Feedback and states").
 *
 * Signing in is the only way a session starts, and this screen is where it happens: the form checks
 * what the visitor typed, hands the credentials to the session — which keeps the token and the user
 * the API answered with — and returns them to the route a guard interrupted, or to the dashboard when
 * nothing did. Whatever the API refuses is shown where the visitor can see it, with the field it
 * named marked and what they typed left alone, so a wrong password costs them only the correction.
 */
export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [credentials, setCredentials] = useState<Credentials>({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [refusal, setRefusal] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function typeEmail(email: string) {
    setCredentials((typed) => ({ ...typed, email }));
  }

  function typePassword(password: string) {
    setCredentials((typed) => ({ ...typed, password }));
  }

  async function signInThenReturn(to: string) {
    setBusy(true);

    try {
      await signIn(credentials);
      void navigate(to, { replace: true });
    } catch (error) {
      const refused = refusalOf(error);

      setFieldErrors(refused.fields);
      setRefusal(refused.message);
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const refused: FieldErrors = {
      email: checkEmail(credentials.email),
      password: checkPassword(credentials.password),
    };

    if (refused.email || refused.password) {
      setFieldErrors(refused);
      setRefusal(null);
      return;
    }

    setFieldErrors({});
    setRefusal(null);
    void signInThenReturn(destinationOf(location.state));
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-display font-semibold text-ink">Sign in</h1>
      <p className="mt-3 text-body text-ink-muted">
        Book tickets for the events you want to be at.
      </p>
      <Card className="mt-6 p-6">
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          {refusal ? <Notice tone="danger">{refusal}</Notice> : null}
          <TextInput
            label="Email address"
            type="email"
            name="email"
            autoComplete="email"
            value={credentials.email}
            onChange={(event) => typeEmail(event.target.value)}
            message={fieldErrors.email}
            tone={fieldErrors.email ? 'error' : 'hint'}
          />
          <TextInput
            label="Password"
            type="password"
            name="password"
            autoComplete="current-password"
            value={credentials.password}
            onChange={(event) => typePassword(event.target.value)}
            message={fieldErrors.password}
            tone={fieldErrors.password ? 'error' : 'hint'}
          />
          <Button type="submit" busy={busy} className="mt-2">
            Sign in
          </Button>
        </form>
      </Card>
      <p className="mt-6 text-small text-ink-muted">
        New here?{' '}
        <Link
          to="/register"
          className={cn('rounded-field text-primary hover:underline', FOCUS_RING)}
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
