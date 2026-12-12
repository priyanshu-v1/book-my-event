import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { readStoredSession } from '../lib/sessionStorage';
import { refusal, TEST_API_BASE_URL, TEST_SESSION, TEST_USER } from '../test/mocks/handlers';
import { server } from '../test/mocks/server';
import { renderWithProviders } from '../test/renderWithProviders';
import type { ApiSuccess } from '../types/api';
import type { Session, User } from '../types/auth';
import { RegisterPage } from './RegisterPage';

/** The two endpoints a registration reaches: the one that makes the account, and the one it signs in. */
const REGISTRATION_URL = `${TEST_API_BASE_URL}/auth/register`;
const LOGIN_URL = `${TEST_API_BASE_URL}/auth/login`;

/** What the visitor types into the form. */
const ACCOUNT = {
  name: 'Grace Hopper',
  email: 'grace@bookmyevent.test',
  password: 'correct-horse',
};

/** The screen a finished registration lands on. */
function Dashboard() {
  return <h1>Dashboard</h1>;
}

/** The registration screen at its own address, with the screen it signs in to. */
function renderRegister() {
  return renderWithProviders(
    <MemoryRouter initialEntries={['/register']}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/" element={<Dashboard />} />
      </Routes>
    </MemoryRouter>,
  );
}

/** Types the account into the form, over the password the case states. */
async function createAccountWith(
  user: ReturnType<typeof userEvent.setup>,
  password = ACCOUNT.password,
) {
  await user.type(screen.getByLabelText('Name'), ACCOUNT.name);
  await user.type(screen.getByLabelText('Email address'), ACCOUNT.email);
  await user.type(screen.getByLabelText('Password'), password);
}

/** Answers the registration, recording what it was sent. */
function recordRegistration() {
  const sent = vi.fn();

  server.use(
    http.post(REGISTRATION_URL, async ({ request }) => {
      sent(await request.json());

      return HttpResponse.json(
        { success: true, data: { user: TEST_USER } } satisfies ApiSuccess<{ user: User }>,
        { status: 201 },
      );
    }),
  );

  return sent;
}

/** Answers the sign-in a registration makes afterwards, recording the credentials it carried. */
function recordSignIn() {
  const sent = vi.fn();

  server.use(
    http.post(LOGIN_URL, async ({ request }) => {
      sent(await request.json());

      return HttpResponse.json({ success: true, data: TEST_SESSION } satisfies ApiSuccess<Session>);
    }),
  );

  return sent;
}

/** Holds the registration open until the case lets it go, so the working form can be seen. */
function holdRegistration() {
  let release = () => {};

  const held = new Promise<void>((resolve) => {
    release = resolve;
  });

  server.use(
    http.post(REGISTRATION_URL, async () => {
      await held;

      return HttpResponse.json(
        { success: true, data: { user: TEST_USER } } satisfies ApiSuccess<{ user: User }>,
        { status: 201 },
      );
    }),
  );

  return release;
}

/**
 * The registration screen (`specs/06`, "Session", "Screens and routes" and "Feedback and states").
 *
 * The API answers a registration with the created account and nothing else, so signing the new
 * account in is this screen's own work: it keeps the credentials the visitor typed, registers, and
 * then signs in over the same login endpoint the login screen uses — which is what puts them on the
 * dashboard signed in rather than on a second form. The checks it makes are about shape alone, and
 * whatever the API refuses is shown where the visitor can see it, with what they typed left alone.
 */
describe('RegisterPage', () => {
  it('shows the fields a new account is made with', () => {
    renderRegister();

    expect(screen.getByRole('heading', { name: 'Create an account' })).toBeVisible();
    expect(screen.getByLabelText('Name')).toBeVisible();
    expect(screen.getByLabelText('Email address')).toHaveAttribute('type', 'email');
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: 'Create account' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
  });

  it('refuses a form nobody filled in, without asking the API', async () => {
    const user = userEvent.setup();
    const sent = recordRegistration();
    renderRegister();

    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('Enter your name.');
    expect(screen.getByLabelText('Email address')).toHaveAccessibleDescription(
      'Enter your email address.',
    );
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your password.');
    expect(sent).not.toHaveBeenCalled();
    expect(readStoredSession()).toBeNull();
  });

  it('refuses a password shorter than eight characters', async () => {
    const user = userEvent.setup();
    const sent = recordRegistration();
    renderRegister();
    await createAccountWith(user, '1234567');

    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
      'Use at least 8 characters.',
    );
    expect(screen.getByLabelText('Password')).toBeInvalid();
    expect(sent).not.toHaveBeenCalled();
    expect(readStoredSession()).toBeNull();
  });

  it("shows the API's message when the email is already registered", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(REGISTRATION_URL, () =>
        refusal(
          {
            code: 'EMAIL_ALREADY_REGISTERED',
            message: 'That email address is already registered.',
          },
          409,
        ),
      ),
    );
    renderRegister();

    await createAccountWith(user);
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'That email address is already registered.',
    );
    expect(screen.getByLabelText('Email address')).toHaveValue(ACCOUNT.email);
    expect(readStoredSession()).toBeNull();
  });

  it('marks the field the API refused and shows the message it sent', async () => {
    const user = userEvent.setup();
    const details = [{ field: 'password', message: 'Use a password nobody has used before.' }];
    server.use(
      http.post(REGISTRATION_URL, () =>
        refusal({ code: 'VALIDATION_ERROR', message: 'The request is not valid.', details }, 400),
      ),
    );
    renderRegister();

    await createAccountWith(user);
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => {
      expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
        'Use a password nobody has used before.',
      );
    });
    expect(screen.getByLabelText('Password')).toBeInvalid();
    expect(readStoredSession()).toBeNull();
  });

  it('signs the new account in and shows the dashboard', async () => {
    const user = userEvent.setup();
    const registered = recordRegistration();
    const signedIn = recordSignIn();
    renderRegister();

    await createAccountWith(user);
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeVisible();
    expect(registered).toHaveBeenCalledWith(ACCOUNT);
    expect(signedIn).toHaveBeenCalledWith({
      email: ACCOUNT.email,
      password: ACCOUNT.password,
    });
    expect(readStoredSession()).toEqual(TEST_SESSION);
  });

  it('shows the form as working while it is registering', async () => {
    const user = userEvent.setup();
    const release = holdRegistration();
    renderRegister();
    await createAccountWith(user);
    const submit = screen.getByRole('button', { name: 'Create account' });

    await user.click(submit);

    await waitFor(() => {
      expect(submit).toBeDisabled();
    });
    expect(submit).toHaveAttribute('aria-busy', 'true');

    release();

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeVisible();
  });
});
