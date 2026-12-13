import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { config as loadDotenv } from 'dotenv';
import { z } from 'zod';

/**
 * Environment configuration for the API.
 *
 * The environment is read and validated in one place, so a misconfigured process fails
 * immediately with every problem listed at once rather than failing later, at the first use
 * of a variable. Nothing else in the codebase reads `process.env` directly.
 */

// `backend/.env` sits two levels above this file in both layouts — `src/config/env.ts` while
// developing and `dist/config/env.js` once built — so the path never depends on the working
// directory the process was started from. Existing variables win and a missing file is fine,
// which is what a hosted deployment that injects its own environment expects.
loadDotenv({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../../.env'), quiet: true });

const nodeEnvSchema = z.enum(['development', 'test', 'production']);
const portSchema = z.coerce.number().int().min(1).max(65535);

/** A short secret is brute-forceable, so a signing secret has a floor rather than only a shape. */
const JWT_SECRET_MIN_LENGTH = 32;

/**
 * A token lifetime with a unit: `30m`, `24h`, `7d`. A bare number is ambiguous, so it is refused.
 */
const JWT_EXPIRES_IN_PATTERN = /^(\d+)([smhd])$/;

/** How many seconds one unit of a token lifetime is worth. */
const DURATION_UNITS_IN_SECONDS: Record<string, number> = { s: 1, m: 60, h: 3_600, d: 86_400 };

/**
 * Where the SPA is served from while developing, and therefore the origin the API answers for when
 * nothing is configured — so a fresh checkout needs no configuration at all.
 */
const CORS_ORIGINS_DEFAULT = 'http://localhost:5173';

/**
 * The origins a browser may call the API from.
 *
 * One variable holds the whole list, so another origin — a second dev port, a preview build, a
 * hosted front end — is added by configuration rather than by code:
 * `CORS_ORIGINS="http://localhost:5173,https://app.example.com"`. Every entry is validated as a URL
 * and a list that names nothing is refused, so a typo is reported at boot with the rest of the
 * environment instead of by a browser that quietly refuses to call the API.
 */
const corsOriginsSchema = z
  .string()
  .default(CORS_ORIGINS_DEFAULT)
  .transform((value) =>
    value
      .split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin !== ''),
  )
  .pipe(z.array(z.url()).min(1));

// NODE_ENV, PORT and the JWT settings are the variables every run needs; the database URL is
// resolved separately below, because which of the two URL variables applies depends on NODE_ENV.
const envSchema = z.object({
  NODE_ENV: nodeEnvSchema.default('development'),
  PORT: portSchema.default(4000),
  JWT_SECRET: z
    .string()
    .min(JWT_SECRET_MIN_LENGTH, `JWT_SECRET must be at least ${JWT_SECRET_MIN_LENGTH} characters`),
  JWT_EXPIRES_IN: z
    .string()
    .regex(JWT_EXPIRES_IN_PATTERN, 'JWT_EXPIRES_IN must be a duration with a unit, such as 24h')
    .default('24h'),
  CORS_ORIGINS: corsOriginsSchema,
});

/**
 * The number of seconds the lifetime describes.
 *
 * @throws {Error} when the value does not match the pattern the schema enforces, which cannot happen
 * for a validated environment and must not pass silently if it ever does.
 */
function durationInSeconds(lifetime: string): number {
  const match = JWT_EXPIRES_IN_PATTERN.exec(lifetime);

  if (!match) {
    throw new Error(`Unreadable token lifetime: ${lifetime}`);
  }

  const [, amount, unit] = match;

  return Number(amount) * DURATION_UNITS_IN_SECONDS[unit];
}

export type NodeEnv = z.infer<typeof nodeEnvSchema>;

export interface EnvIssue {
  readonly path: string;
  readonly message: string;
}

export interface Env {
  readonly nodeEnv: NodeEnv;
  readonly port: number;
  readonly databaseUrl: string;
  readonly jwtSecret: string;
  readonly jwtExpiresInSeconds: number;
  /** The browser origins a request may come from, in the order they were configured. */
  readonly corsOrigins: readonly string[];
}

export class EnvValidationError extends Error {
  readonly issues: readonly EnvIssue[];

  constructor(issues: readonly EnvIssue[]) {
    super(
      [
        'Invalid environment configuration:',
        ...issues.map((issue) => `  - ${issue.path}: ${issue.message}`),
      ].join('\n'),
    );

    this.name = 'EnvValidationError';
    this.issues = issues;
  }
}

/** The variable that holds the database URL: the test database in tests, the real one otherwise. */
function databaseUrlField(nodeEnv: NodeEnv): 'DATABASE_URL' | 'TEST_DATABASE_URL' {
  return nodeEnv === 'test' ? 'TEST_DATABASE_URL' : 'DATABASE_URL';
}

function isNodeEnv(value: string | undefined): value is NodeEnv {
  return nodeEnvSchema.safeParse(value).success;
}

function isPostgresUrl(value: string): boolean {
  try {
    return new URL(value).protocol.startsWith('postgres');
  } catch {
    return false;
  }
}

type DatabaseUrlResolution = { readonly databaseUrl: string } | { readonly issue: EnvIssue };

/** The connection string `nodeEnv` runs against, or the issue that blocks startup. */
function resolveDatabaseUrl(nodeEnv: NodeEnv, source: NodeJS.ProcessEnv): DatabaseUrlResolution {
  const field = databaseUrlField(nodeEnv);
  const value = source[field];

  if (!value) {
    return { issue: { path: field, message: `${field} is required when NODE_ENV is ${nodeEnv}` } };
  }

  if (!isPostgresUrl(value)) {
    return { issue: { path: field, message: `${field} must be a PostgreSQL connection string` } };
  }

  return { databaseUrl: value };
}

/**
 * The database URL issues an environment that is already invalid still has to report.
 *
 * An unusable NODE_ENV contributes none: the schema reports it on its own, and without it there
 * is no way to tell which of the two URLs the process would have run against.
 */
function databaseUrlIssues(source: NodeJS.ProcessEnv): EnvIssue[] {
  const nodeEnv = source.NODE_ENV;

  if (!isNodeEnv(nodeEnv)) {
    return [];
  }

  const resolved = resolveDatabaseUrl(nodeEnv, source);

  return 'issue' in resolved ? [resolved.issue] : [];
}

/**
 * Validates an environment object and resolves the configuration the API runs with.
 *
 * Takes the environment as an argument instead of reading `process.env` so that the
 * `NODE_ENV`-dependent database switch is testable without mutating the real environment.
 *
 * @throws {EnvValidationError} when a variable is missing or invalid.
 */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);

  if (!parsed.success) {
    // The database URL is resolved even here, so one run reports everything that must be fixed.
    const issues: EnvIssue[] = parsed.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));

    throw new EnvValidationError([...issues, ...databaseUrlIssues(source)]);
  }

  const {
    NODE_ENV: nodeEnv,
    PORT: port,
    JWT_SECRET: jwtSecret,
    JWT_EXPIRES_IN: jwtExpiresIn,
    CORS_ORIGINS: corsOrigins,
  } = parsed.data;
  const resolved = resolveDatabaseUrl(nodeEnv, source);

  if ('issue' in resolved) {
    throw new EnvValidationError([resolved.issue]);
  }

  return {
    nodeEnv,
    port,
    databaseUrl: resolved.databaseUrl,
    jwtSecret,
    jwtExpiresInSeconds: durationInSeconds(jwtExpiresIn),
    corsOrigins,
  };
}

let cached: Env | undefined;

/**
 * The validated environment, read once per process.
 *
 * @throws {EnvValidationError} on the first call when the environment is invalid.
 */
export function getEnv(): Env {
  cached ??= loadEnv();

  return cached;
}

/**
 * The rules a seeded account's credentials obey, stated once for both seeded accounts.
 *
 * The name and the email are normalised the way `specs/02-authentication.md` normalises a
 * registration, so the account the seed writes is the account a login would find; the password is a
 * plain value on its way to `hashPassword` and is never stored as it stands.
 */
const accountFieldSchemas = {
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8),
};

const adminSeedSchema = z.object({
  ADMIN_NAME: accountFieldSchemas.name,
  ADMIN_EMAIL: accountFieldSchemas.email,
  ADMIN_PASSWORD: accountFieldSchemas.password,
});

const userSeedSchema = z.object({
  USER_NAME: accountFieldSchemas.name,
  USER_EMAIL: accountFieldSchemas.email,
  USER_PASSWORD: accountFieldSchemas.password,
});

/** The credentials one seeded account is created from. */
export interface SeedAccount {
  readonly name: string;
  readonly email: string;
  readonly password: string;
}

/** The single error a seed reports for an incomplete environment, listing every offender. */
function seedIssuesError(error: z.ZodError): EnvValidationError {
  return new EnvValidationError(
    error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
  );
}

/**
 * The admin credentials the seed script runs with: it creates the admin from them when no account
 * holds `ADMIN_EMAIL` yet, and leaves the account that does hold it alone.
 *
 * Deliberately not part of `loadEnv()`: the API has no use for them, and a process that never seeds
 * must not refuse to boot because an admin password is missing. Only the seed reads this, and it
 * reads the environment through here so `process.env` still has exactly one reader.
 *
 * @throws {EnvValidationError} when a variable is missing or unusable, listing every offender.
 */
export function loadSeedEnv(source: NodeJS.ProcessEnv = process.env): SeedAccount {
  const parsed = adminSeedSchema.safeParse(source);

  if (!parsed.success) {
    throw seedIssuesError(parsed.error);
  }

  const { ADMIN_NAME: name, ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = parsed.data;

  return { name, email, password };
}

/**
 * The demo user's credentials the seed script creates.
 *
 * The counterpart of `loadSeedEnv`, read under its own prefix so the two seeded accounts can never be
 * confused for one another, and kept out of `loadEnv()` for the same reason: the API has no use for a
 * password that only a seed writes.
 *
 * @throws {EnvValidationError} when a variable is missing or unusable, listing every offender.
 */
export function loadSeedUserEnv(source: NodeJS.ProcessEnv = process.env): SeedAccount {
  const parsed = userSeedSchema.safeParse(source);

  if (!parsed.success) {
    throw seedIssuesError(parsed.error);
  }

  const { USER_NAME: name, USER_EMAIL: email, USER_PASSWORD: password } = parsed.data;

  return { name, email, password };
}

/**
 * The database a seed run writes to: the development one by default, the production one only when a
 * run asks for it and the environment it runs in agrees.
 *
 * The test environment names the database the suite runs against, which nothing seeds — the seed
 * suites drive the writers directly — so it is not a target a run can name.
 */
export type SeedTarget = Exclude<NodeEnv, 'test'>;

/**
 * The target the environment itself names.
 *
 * A run and its environment have to agree on which database is being written: a development
 * environment names the development database, a production environment the production one, and
 * `NODE_ENV` is the one place that distinction already lives — the same switch that picks the URL.
 * The default mirrors `loadEnv`'s, so the target and the URL are never read from two different
 * values.
 *
 * @throws {EnvValidationError} when NODE_ENV is the test environment, or names no environment at all.
 */
export function loadSeedTarget(source: NodeJS.ProcessEnv = process.env): SeedTarget {
  const parsed = nodeEnvSchema.safeParse(source.NODE_ENV ?? 'development');

  if (!parsed.success) {
    throw new EnvValidationError([
      { path: 'NODE_ENV', message: 'NODE_ENV must be development, test or production' },
    ]);
  }

  const nodeEnv = parsed.data;

  if (nodeEnv === 'test') {
    throw new EnvValidationError([
      {
        path: 'NODE_ENV',
        message: 'a seed run targets the development or production database, not the test database',
      },
    ]);
  }

  return nodeEnv;
}
