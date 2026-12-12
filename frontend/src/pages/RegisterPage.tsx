import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { register } from '../api/auth';
import { ApiError } from '../api/client';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Notice } from '../components/Notice';
import { TextInput } from '../components/TextInput';
import { useAuth } from '../context/authContext';
import { cn } from '../lib/cn';
import { checkEmail, checkName, checkPassword, MINIMUM_PASSWORD_LENGTH } from '../lib/formChecks';
import { FOCUS_RING } from '../lib/focusRing';

/** Where a finished registration lands: the dashboard, signed in. */
const DASHBOARD = '/';

/** What the form says when the trouble is not something the API described. */
const UNEXPECTED_FAILURE = 'Something went wrong. Please try again.';

/** What the visitor has typed so far. */
interface Account {
  name: string;
  email: string;
  password: string;
}

/** The message a field is showing, keyed by the field it belongs to. */
type FieldErrors = Partial<Record<keyof Account, string>>;

/** What a refusal turned out to be: the fields it named, and what it says about the form itself. */
interface Refusal {
  fields: FieldErrors;
  message: string | null;
}

/**
 * Reads one failure the way this form shows it (`specs/06`, "Feedback and states").
 *
 * A `details` entry belongs beside the field it names, so the visitor reads the API's message
 * next to the value it is about; a refusal that names no field — a duplicate email, say — is the
 * form's own message. Anything that is not the API's answer is reported as a plain failure, because
 * a fault in the client must not be dressed up as a refusal, and is logged so it is not lost either.
 */
function refusalOf(error: unknown): Refusal {
  if (!(error instanceof ApiError)) {
    console.error(error);

    return { fields: {}, message: UNEXPECTED_FAILURE };
  }

  const fields: FieldErrors = {};

  for (const detail of error.details ?? []) {
    if (detail.field === 'name' || detail.field === 'email' || detail.field === 'password') {
      fields[detail.field] = detail.message;
    }
  }

  return { fields, message: Object.keys(fields).length > 0 ? null : error.message };
}

/**
 * The registration screen (`specs/06`, "Screens and routes", "Session" and "Feedback and states").
 *
 * The API answers a registration with the created account and nothing else, so signing the new
 * account in is this screen's own work: it keeps the credentials the visitor typed, makes the
 * account, and then signs in over the same login endpoint the login screen uses — which is what puts
 * them on the dashboard signed in rather than on a second form. The checks it makes are about shape
 * alone, and whatever the API refuses is shown where the visitor can see it, with what they typed
 * left alone.
 */
export function RegisterPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [account, setAccount] = useState<Account>({ name: '', email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [refusal, setRefusal] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function typeName(name: string) {
    setAccount((typed) => ({ ...typed, name }));
  }

  function typeEmail(email: string) {
    setAccount((typed) => ({ ...typed, email }));
  }

  function typePassword(password: string) {
    setAccount((typed) => ({ ...typed, password }));
  }

  async function registerThenSignIn() {
    setBusy(true);

    try {
      await register(account);
      await signIn({ email: account.email, password: account.password });
      void navigate(DASHBOARD, { replace: true });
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
      name: checkName(account.name),
      email: checkEmail(account.email),
      password: checkPassword(account.password, MINIMUM_PASSWORD_LENGTH),
    };

    if (refused.name || refused.email || refused.password) {
      setFieldErrors(refused);
      setRefusal(null);
      return;
    }

    setFieldErrors({});
    setRefusal(null);
    void registerThenSignIn();
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-display font-semibold text-ink">Create an account</h1>
      <p className="mt-3 text-body text-ink-muted">
        An account is all you need to book tickets for an event.
      </p>
      <Card className="mt-6 p-6">
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          {refusal ? <Notice tone="danger">{refusal}</Notice> : null}
          <TextInput
            label="Name"
            name="name"
            autoComplete="name"
            value={account.name}
            onChange={(event) => typeName(event.target.value)}
            message={fieldErrors.name}
            tone={fieldErrors.name ? 'error' : 'hint'}
          />
          <TextInput
            label="Email address"
            type="email"
            name="email"
            autoComplete="email"
            value={account.email}
            onChange={(event) => typeEmail(event.target.value)}
            message={fieldErrors.email}
            tone={fieldErrors.email ? 'error' : 'hint'}
          />
          <TextInput
            label="Password"
            type="password"
            name="password"
            autoComplete="new-password"
            value={account.password}
            onChange={(event) => typePassword(event.target.value)}
            message={fieldErrors.password}
            tone={fieldErrors.password ? 'error' : 'hint'}
          />
          <Button type="submit" busy={busy} className="mt-2">
            Create account
          </Button>
        </form>
      </Card>
      <p className="mt-6 text-small text-ink-muted">
        Already have an account?{' '}
        <Link to="/login" className={cn('rounded-field text-primary hover:underline', FOCUS_RING)}>
          Sign in
        </Link>
      </p>
    </div>
  );
}
