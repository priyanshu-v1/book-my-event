import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { RequireAuth } from '../components/RequireAuth';
import { readStoredSession } from '../lib/sessionStorage';
import { refusal, TEST_API_BASE_URL, TEST_SESSION } from '../test/mocks/handlers';
import { server } from '../test/mocks/server';
import { renderWithProviders } from '../test/renderWithProviders';
import type { ApiSuccess } from '../types/api';
import type { Session } from '../types/auth';
import { LoginPage } from './LoginPage';

/** The endpoint the screen signs in through, addressed as the resource module addresses it. */
const LOGIN_URL = `${TEST_API_BASE_URL}/auth/login`;

/** What the visitor types into the form. */
const CREDENTIALS = { email: 'ada@bookmyevent.test', password: 'correct-horse' };

/** The destinations signing in can land on. */
function Dashboard() {
  return <h1>Dashboard</h1>;
}

function MyBookings() {
  return <h1>My bookings</h1>;
}

/** The login screen at one address, with the dashboard a plain visit signs in to. */
function renderLogin(
  entry: { pathname: string; state?: { from?: string } } = { pathname: '/login' },
) {
  return renderWithProviders(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<Dashboard />} />
      </Routes>
    </MemoryRouter>,
  );
}

/** The whole interrupted flow: the guard sends the guest to login, and signing in returns them. */
function renderInterruptedFlow() {
  return renderWithProviders(
    <MemoryRouter initialEntries={['/bookings']}>
      <Routes>
        <Route element={<RequireAuth />}>
          <Route path="/bookings" element={<MyBookings />} />
        </Route>
        <Route path="/login" element={<LoginPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

/** Answers the sign-in, recording what it carried. */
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

/** Holds the sign-in open until the case lets it go, so the working form can be seen. */
function holdSignIn() {
  let release = () => {};

  const held = new Promise<void>((resolve) => {
    release = resolve;
  });

  server.use(
    http.post(LOGIN_URL, async () => {
      await held;

      return HttpResponse.json({ success: true, data: TEST_SESSION } satisfies ApiSuccess<Session>);
    }),
  );

  return release;
}

/** Types the credentials a case signs in with. */
async function signInWith(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Email address'), CREDENTIALS.email);
  await user.type(screen.getByLabelText('Password'), CREDENTIALS.password);
}

/**
 * The login screen (`specs/06`, "Session", "Screens and routes" and "Feedback and states").
 *
 * Signing in is the only way a session starts, and this screen is where it happens: the form checks
 * what the visitor typed — an address shaped like one, a password that is there — and then hands the
 * credentials to the session, which keeps the token and the user the API answers with. What the API
 * refuses is shown where the visitor can see it, with the field it names marked and a refusal that
 * names no field left as the form's own message, so nothing they typed is lost. Signing in returns
 * them to the screen the guard interrupted, or to the dashboard when nothing did.
 */
describe('LoginPage', () => {
  it('shows the fields a visitor signs in with', () => {
    renderLogin();

    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    expect(screen.getByLabelText('Email address')).toHaveAttribute('type', 'email');
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute(
      'href',
      '/register',
    );
  });

  it('refuses a form nobody filled in, without asking the API', async () => {
    const user = userEvent.setup();
    const sent = recordSignIn();
    renderLogin();

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(screen.getByLabelText('Email address')).toHaveAccessibleDescription(
      'Enter your email address.',
    );
    expect(screen.getByLabelText('Email address')).toBeInvalid();
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your password.');
    expect(sent).not.toHaveBeenCalled();
    expect(readStoredSession()).toBeNull();
  });

  it("shows the API's refusal and keeps what the visitor typed", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(LOGIN_URL, () =>
        refusal({ code: 'INVALID_CREDENTIALS', message: 'Email and password do not match.' }, 401),
      ),
    );
    renderLogin();

    await signInWith(user);
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email and password do not match.');
    expect(screen.getByLabelText('Email address')).toHaveValue(CREDENTIALS.email);
    expect(screen.getByLabelText('Password')).toHaveValue(CREDENTIALS.password);
    expect(readStoredSession()).toBeNull();
  });

  it('marks the field the API refused and shows the message it sent', async () => {
    const user = userEvent.setup();
    const details = [{ field: 'email', message: 'Enter a valid email address.' }];
    server.use(
      http.post(LOGIN_URL, () =>
        refusal({ code: 'VALIDATION_ERROR', message: 'The request is not valid.', details }, 400),
      ),
    );
    renderLogin();

    await signInWith(user);
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(screen.getByLabelText('Email address')).toHaveAccessibleDescription(
        'Enter a valid email address.',
      );
    });
    expect(screen.getByLabelText('Email address')).toBeInvalid();
    expect(readStoredSession()).toBeNull();
  });

  it('signs the visitor in and shows the dashboard', async () => {
    const user = userEvent.setup();
    const sent = recordSignIn();
    renderLogin();

    await signInWith(user);
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeVisible();
    expect(sent).toHaveBeenCalledWith(CREDENTIALS);
    expect(readStoredSession()).toEqual(TEST_SESSION);
  });

  it('returns the visitor to the route the guard interrupted', async () => {
    const user = userEvent.setup();
    const sent = recordSignIn();
    renderInterruptedFlow();

    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeVisible();

    await signInWith(user);
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { name: 'My bookings' })).toBeVisible();
    expect(sent).toHaveBeenCalledWith(CREDENTIALS);
  });

  it('shows the form as working while it is signing in', async () => {
    const user = userEvent.setup();
    const release = holdSignIn();
    renderLogin();
    await signInWith(user);
    const submit = screen.getByRole('button', { name: 'Sign in' });

    await user.click(submit);

    await waitFor(() => {
      expect(submit).toBeDisabled();
    });
    expect(submit).toHaveAttribute('aria-busy', 'true');

    release();

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeVisible();
  });
});
