import { describe, expect, it } from 'vitest';

import { EnvValidationError, loadEnv, loadSeedEnv, loadSeedUserEnv } from '../../src/config/env.js';

const DEVELOPMENT_DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/book_my_event';
const TEST_DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/book_my_event_test';

/** Comfortably above the floor `loadEnv` puts on a signing secret, and obviously not a real one. */
const JWT_SECRET = 'test-signing-secret-at-least-32-characters';

/** A source that satisfies the variables every case needs, before a case spoils one of them. */
function validSource(overrides: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  return { DATABASE_URL: DEVELOPMENT_DATABASE_URL, JWT_SECRET, ...overrides };
}

/**
 * Runs a validating loader and returns the issue paths of the error it is expected to raise.
 *
 * All three loaders refuse an environment the same way — an `EnvValidationError` listing every
 * offending variable — so reading one is reading them all, and a case says which loader it is about
 * by passing it in.
 */
function issuesOf(
  load: (source: NodeJS.ProcessEnv) => unknown,
  source: NodeJS.ProcessEnv,
): readonly string[] {
  try {
    load(source);
  } catch (error) {
    if (error instanceof EnvValidationError) {
      return error.issues.map((issue) => issue.path);
    }

    throw error;
  }

  throw new Error('the loader accepted an environment that should have been rejected');
}

/** Runs `loadEnv` and returns the issue paths of the validation error it is expected to raise. */
function issuePaths(source: NodeJS.ProcessEnv): readonly string[] {
  return issuesOf(loadEnv, source);
}

describe('loadEnv', () => {
  describe('database URL', () => {
    it('uses DATABASE_URL outside the test environment', () => {
      const env = loadEnv(validSource({ NODE_ENV: 'development' }));

      expect(env).toEqual({
        nodeEnv: 'development',
        port: 4000,
        databaseUrl: DEVELOPMENT_DATABASE_URL,
        jwtSecret: JWT_SECRET,
        jwtExpiresInSeconds: 86_400,
        // Nothing is configured here, so the list is the one the module defaults to: the origin the
        // SPA is served from while developing.
        corsOrigins: ['http://localhost:5173'],
      });
    });

    it('uses TEST_DATABASE_URL in the test environment', () => {
      const env = loadEnv(validSource({ NODE_ENV: 'test', TEST_DATABASE_URL }));

      expect(env.databaseUrl).toBe(TEST_DATABASE_URL);
    });

    it('validates only the URL the current NODE_ENV uses', () => {
      const env = loadEnv(
        validSource({
          NODE_ENV: 'test',
          DATABASE_URL: 'not-a-connection-string',
          TEST_DATABASE_URL,
        }),
      );

      expect(env.databaseUrl).toBe(TEST_DATABASE_URL);
    });

    it('reads the given source rather than process.env', () => {
      const databaseUrl = 'postgresql://someone:secret@example.test:5432/other_db';

      expect(loadEnv(validSource({ DATABASE_URL: databaseUrl })).databaseUrl).toBe(databaseUrl);
    });

    it('reports TEST_DATABASE_URL as required when NODE_ENV is test', () => {
      const source = validSource({ NODE_ENV: 'test' });

      expect(() => loadEnv(source)).toThrow(EnvValidationError);
      expect(() => loadEnv(source)).toThrow(/TEST_DATABASE_URL/);
      expect(issuePaths(source)).toEqual(['TEST_DATABASE_URL']);
    });

    it('reports DATABASE_URL as required outside the test environment', () => {
      expect(issuePaths(validSource({ DATABASE_URL: undefined }))).toEqual(['DATABASE_URL']);
    });

    it('rejects a database URL that is not a PostgreSQL connection string', () => {
      const source = validSource({ DATABASE_URL: 'mysql://localhost:3306/book_my_event' });

      expect(() => loadEnv(source)).toThrow(EnvValidationError);
      expect(issuePaths(source)).toEqual(['DATABASE_URL']);
    });
  });

  describe('defaults', () => {
    it('defaults NODE_ENV to development and PORT to 4000', () => {
      const env = loadEnv(validSource());

      expect(env.nodeEnv).toBe('development');
      expect(env.port).toBe(4000);
    });

    it('reads PORT from the environment as a number', () => {
      expect(loadEnv(validSource({ PORT: '8080' })).port).toBe(8080);
    });
  });

  describe('JWT configuration', () => {
    it('reads the signing secret and the lifetime of a token', () => {
      const env = loadEnv(validSource({ JWT_EXPIRES_IN: '30m' }));

      expect(env.jwtSecret).toBe(JWT_SECRET);
      expect(env.jwtExpiresInSeconds).toBe(1_800);
    });

    it('defaults the lifetime to 24 hours', () => {
      expect(loadEnv(validSource()).jwtExpiresInSeconds).toBe(86_400);
    });

    it('reads a lifetime given in days', () => {
      expect(loadEnv(validSource({ JWT_EXPIRES_IN: '7d' })).jwtExpiresInSeconds).toBe(604_800);
    });

    it('requires a signing secret', () => {
      expect(issuePaths(validSource({ JWT_SECRET: undefined }))).toEqual(['JWT_SECRET']);
    });

    it('rejects a signing secret below the minimum length', () => {
      expect(issuePaths(validSource({ JWT_SECRET: 'too-short-to-sign-anything' }))).toEqual([
        'JWT_SECRET',
      ]);
    });

    it('rejects a lifetime it cannot read', () => {
      expect(issuePaths(validSource({ JWT_EXPIRES_IN: 'soon' }))).toEqual(['JWT_EXPIRES_IN']);
      expect(issuePaths(validSource({ JWT_EXPIRES_IN: '24' }))).toEqual(['JWT_EXPIRES_IN']);
    });
  });

  describe('invalid input', () => {
    it('rejects a PORT that is not a number', () => {
      expect(issuePaths(validSource({ PORT: 'http' }))).toEqual(['PORT']);
    });

    it('rejects a PORT outside the valid range', () => {
      expect(issuePaths(validSource({ PORT: '70000' }))).toEqual(['PORT']);
      expect(issuePaths(validSource({ PORT: '0' }))).toEqual(['PORT']);
    });

    it('rejects an unknown NODE_ENV', () => {
      expect(issuePaths(validSource({ NODE_ENV: 'staging' }))).toEqual(['NODE_ENV']);
    });

    it('reports every invalid variable in a single error', () => {
      const issues = issuePaths({ NODE_ENV: 'development', PORT: 'http', JWT_EXPIRES_IN: 'soon' });

      expect(issues).toEqual(
        expect.arrayContaining(['PORT', 'JWT_SECRET', 'JWT_EXPIRES_IN', 'DATABASE_URL']),
      );
      expect(issues).toHaveLength(4);
    });
  });
});

describe('loadSeedEnv', () => {
  const seedSource = {
    ADMIN_NAME: 'Book My Event Admin',
    ADMIN_EMAIL: 'admin@bookmyevent.test',
    ADMIN_PASSWORD: 'ChangeMe123!',
  };

  /** Runs the seed-environment loader and returns the issue paths it is expected to report. */
  function seedIssuePaths(source: NodeJS.ProcessEnv): readonly string[] {
    return issuesOf(loadSeedEnv, source);
  }

  it('reads the admin credentials the seed script needs', () => {
    expect(loadSeedEnv(seedSource)).toEqual({
      name: 'Book My Event Admin',
      email: 'admin@bookmyevent.test',
      password: 'ChangeMe123!',
    });
  });

  it('normalises the name and the email the way a registration would store them', () => {
    const env = loadSeedEnv({
      ...seedSource,
      ADMIN_NAME: '  Priya Raman  ',
      ADMIN_EMAIL: 'Priya@BookMyEvent.test',
    });

    expect(env).toEqual({
      name: 'Priya Raman',
      email: 'priya@bookmyevent.test',
      password: 'ChangeMe123!',
    });
  });

  it('reports every missing admin variable in a single error', () => {
    expect(seedIssuePaths({})).toEqual(['ADMIN_NAME', 'ADMIN_EMAIL', 'ADMIN_PASSWORD']);
  });

  it('rejects an email that is not an email and a password below the registration floor', () => {
    const source = { ...seedSource, ADMIN_EMAIL: 'not-an-email', ADMIN_PASSWORD: 'short' };

    expect(seedIssuePaths(source)).toEqual(['ADMIN_EMAIL', 'ADMIN_PASSWORD']);
  });
});

describe('loadSeedUserEnv', () => {
  const userSource = {
    USER_NAME: 'Book My Event User',
    USER_EMAIL: 'user@bookmyevent.test',
    USER_PASSWORD: 'BookMe123!',
  };

  it('reads the demo user credentials the seed script needs', () => {
    expect(loadSeedUserEnv(userSource)).toEqual({
      name: 'Book My Event User',
      email: 'user@bookmyevent.test',
      password: 'BookMe123!',
    });
  });

  it('normalises the name and the email the way a registration would store them', () => {
    const env = loadSeedUserEnv({
      ...userSource,
      USER_NAME: '  Arjun Mehta  ',
      USER_EMAIL: 'Arjun@BookMyEvent.test',
    });

    expect(env).toEqual({
      name: 'Arjun Mehta',
      email: 'arjun@bookmyevent.test',
      password: 'BookMe123!',
    });
  });

  it('reports every missing demo-user variable in a single error', () => {
    expect(issuesOf(loadSeedUserEnv, {})).toEqual(['USER_NAME', 'USER_EMAIL', 'USER_PASSWORD']);
  });

  it('rejects an email that is not an email and a password below the registration floor', () => {
    const source = { ...userSource, USER_EMAIL: 'not-an-email', USER_PASSWORD: 'short' };

    expect(issuesOf(loadSeedUserEnv, source)).toEqual(['USER_EMAIL', 'USER_PASSWORD']);
  });

  it('reads its own variables alone, so the two seeded accounts cannot be confused', () => {
    const source = {
      ...userSource,
      ADMIN_NAME: 'Book My Event Admin',
      ADMIN_EMAIL: 'admin@bookmyevent.test',
      ADMIN_PASSWORD: 'ChangeMe123!',
    };

    expect(loadSeedUserEnv(source).email).toBe('user@bookmyevent.test');
  });
});
