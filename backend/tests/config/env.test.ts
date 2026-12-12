import { describe, expect, it } from 'vitest';

import { EnvValidationError, loadEnv, loadSeedEnv } from '../../src/config/env.js';

const DEVELOPMENT_DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/book_my_event';
const TEST_DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/book_my_event_test';

/** Runs `loadEnv` and returns the issue paths of the validation error it is expected to raise. */
function issuePaths(source: NodeJS.ProcessEnv): readonly string[] {
  try {
    loadEnv(source);
  } catch (error) {
    if (error instanceof EnvValidationError) {
      return error.issues.map((issue) => issue.path);
    }

    throw error;
  }

  throw new Error('loadEnv accepted an environment that should have been rejected');
}

describe('loadEnv', () => {
  describe('database URL', () => {
    it('uses DATABASE_URL outside the test environment', () => {
      const env = loadEnv({ NODE_ENV: 'development', DATABASE_URL: DEVELOPMENT_DATABASE_URL });

      expect(env).toEqual({
        nodeEnv: 'development',
        port: 4000,
        databaseUrl: DEVELOPMENT_DATABASE_URL,
      });
    });

    it('uses TEST_DATABASE_URL in the test environment', () => {
      const env = loadEnv({
        NODE_ENV: 'test',
        DATABASE_URL: DEVELOPMENT_DATABASE_URL,
        TEST_DATABASE_URL,
      });

      expect(env.databaseUrl).toBe(TEST_DATABASE_URL);
    });

    it('validates only the URL the current NODE_ENV uses', () => {
      const env = loadEnv({
        NODE_ENV: 'test',
        DATABASE_URL: 'not-a-connection-string',
        TEST_DATABASE_URL,
      });

      expect(env.databaseUrl).toBe(TEST_DATABASE_URL);
    });

    it('reads the given source rather than process.env', () => {
      const databaseUrl = 'postgresql://someone:secret@example.test:5432/other_db';

      expect(loadEnv({ DATABASE_URL: databaseUrl }).databaseUrl).toBe(databaseUrl);
    });

    it('reports TEST_DATABASE_URL as required when NODE_ENV is test', () => {
      const source = { NODE_ENV: 'test', DATABASE_URL: DEVELOPMENT_DATABASE_URL };

      expect(() => loadEnv(source)).toThrow(EnvValidationError);
      expect(() => loadEnv(source)).toThrow(/TEST_DATABASE_URL/);
      expect(issuePaths(source)).toEqual(['TEST_DATABASE_URL']);
    });

    it('reports DATABASE_URL as required outside the test environment', () => {
      expect(issuePaths({ NODE_ENV: 'development', TEST_DATABASE_URL })).toEqual(['DATABASE_URL']);
    });

    it('rejects a database URL that is not a PostgreSQL connection string', () => {
      const source = {
        NODE_ENV: 'development',
        DATABASE_URL: 'mysql://localhost:3306/book_my_event',
      };

      expect(() => loadEnv(source)).toThrow(EnvValidationError);
      expect(issuePaths(source)).toEqual(['DATABASE_URL']);
    });
  });

  describe('defaults', () => {
    it('defaults NODE_ENV to development and PORT to 4000', () => {
      const env = loadEnv({ DATABASE_URL: DEVELOPMENT_DATABASE_URL });

      expect(env.nodeEnv).toBe('development');
      expect(env.port).toBe(4000);
    });

    it('reads PORT from the environment as a number', () => {
      expect(loadEnv({ DATABASE_URL: DEVELOPMENT_DATABASE_URL, PORT: '8080' }).port).toBe(8080);
    });
  });

  describe('invalid input', () => {
    it('rejects a PORT that is not a number', () => {
      expect(issuePaths({ DATABASE_URL: DEVELOPMENT_DATABASE_URL, PORT: 'http' })).toEqual(['PORT']);
    });

    it('rejects a PORT outside the valid range', () => {
      expect(issuePaths({ DATABASE_URL: DEVELOPMENT_DATABASE_URL, PORT: '70000' })).toEqual(['PORT']);
      expect(issuePaths({ DATABASE_URL: DEVELOPMENT_DATABASE_URL, PORT: '0' })).toEqual(['PORT']);
    });

    it('rejects an unknown NODE_ENV', () => {
      const source = { NODE_ENV: 'staging', DATABASE_URL: DEVELOPMENT_DATABASE_URL };

      expect(issuePaths(source)).toEqual(['NODE_ENV']);
    });

    it('reports every invalid variable in a single error', () => {
      const issues = issuePaths({ NODE_ENV: 'development', PORT: 'http' });

      expect(issues).toEqual(expect.arrayContaining(['PORT', 'DATABASE_URL']));
      expect(issues).toHaveLength(2);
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
    try {
      loadSeedEnv(source);
    } catch (error) {
      if (error instanceof EnvValidationError) {
        return error.issues.map((issue) => issue.path);
      }

      throw error;
    }

    throw new Error('loadSeedEnv accepted an environment that should have been rejected');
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

