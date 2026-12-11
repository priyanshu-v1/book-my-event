# 02 — Authentication

**Status:** agreed · **Owns:** registration, login, tokens, roles, admin seeding.

## Purpose

Establish who is calling the API. Every protected endpoint in `specs/03`–`05` depends on the identity
and role decided here.

## Scope

**In:** registration, login, token issuance and verification, role-based access (user vs admin),
admin seeding.
**Out:** password reset, email verification, refresh tokens, social login, account deactivation,
profile editing.

## Endpoints

| Method | Path | Access | Request body | Success | Failure |
| --- | --- | --- | --- | --- | --- |
| POST | `/api/auth/register` | public | `name`, `email`, `password` | 201 `data.user` | 400 `VALIDATION_ERROR`, 409 `EMAIL_ALREADY_REGISTERED` |
| POST | `/api/auth/login` | public | `email`, `password` | 200 `data.token` + `data.user` | 400 `VALIDATION_ERROR`, 401 `INVALID_CREDENTIALS` |

`data.user` carries `id`, `name`, `email`, `role` and `createdAt` — never credential fields.

## Behaviour

**Registration**
1. Validate input: `name` non-empty, `email` a valid address, `password` at least 8 characters.
2. Normalise the email (trim, lower-case) and reject one that already exists.
3. Hash the password, store the account with role `USER`, and return the user without credentials.

**Login**
1. Validate that `email` and `password` are present.
2. Look the account up by normalised email and verify the password against the stored hash.
3. Issue a signed token carrying the user id and role, expiring after the configured duration.
4. Return the token and the user.

**Protected access**
- Requests must carry `Authorization: Bearer <token>`, well formed, unexpired and signed with the
  configured secret.
- A valid token identifies the caller; the role decides whether admin-only endpoints are allowed.
- The frontend stores the token and attaches it to every call; a 401 clears the session and returns
  the user to login.

## Business rules

1. New accounts are always `USER`. `ADMIN` is assigned only by the seed script.
2. Passwords are stored only as a strong hash; a hash never leaves the server.
3. Duplicate emails are rejected regardless of casing or surrounding whitespace.
4. Login failures use one message whether the email is unknown or the password is wrong, so the
   endpoint cannot be used to discover which emails exist.
5. An admin-only endpoint refuses a valid non-admin caller with 403 — not 401, and not 404.
6. Tokens expire; an expired token is treated exactly like a missing one.

## Edge cases

- Registering an email that differs only in case from an existing one → 409.
- Registering with a password shorter than 8 characters → 400 with per-field details.
- Missing, malformed or tampered token → 401 `UNAUTHENTICATED`, with no data returned.
- Expired token → 401 `UNAUTHENTICATED`.
- A normal user calling an admin-only endpoint → 403 `FORBIDDEN`.
- Correct email with a wrong password → 401 `INVALID_CREDENTIALS`.
- Seed script run twice → no duplicate admin, no error.

## Considerations

- Token payload stays minimal (user id and role); the API is stateless, so revocation is out of scope.
  Logging out is a client-side token discard.
- Password hashing cost must stay fast enough for tests but strong enough for real use.

## Dependencies

- Needs the `User` entity (`specs/01-data-model.md`) and the `JWT_SECRET`, `JWT_EXPIRES_IN`,
  `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` environment variables.
- Required by `specs/03-events.md`, `specs/04-event-search.md` and `specs/05-bookings.md`; their
  protected-endpoint tests reuse this middleware.
- The frontend login and registration screens, the stored token and the protected/admin route guards
  depend on this contract.
