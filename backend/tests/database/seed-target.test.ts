import { describe, expect, it } from 'vitest';

import { databaseLabelOf, seedTargetOf } from '../../prisma/seed-target.js';
import { EnvValidationError, loadSeedTarget } from '../../src/config/env.js';

/**
 * Which database a seed run writes to, and the guard that keeps a production write deliberate
 * (`specs/01-data-model.md`, "Seeding").
 *
 * A run states its target and the environment it runs in has to agree, because the connection itself
 * comes from the environment: a development environment can therefore never be talked into writing to
 * the production database, however the arguments are spelled. Production takes a second,
 * operator-typed confirmation. Every rule is read before the entry point calls its first writer, and
 * the guard itself reads nothing but arguments and the environment — which is why it can be stated
 * without a database.
 */

const DEVELOPMENT_ENV: NodeJS.ProcessEnv = { NODE_ENV: 'development' };
const PRODUCTION_ENV: NodeJS.ProcessEnv = { NODE_ENV: 'production' };

/** The arguments a confirmed production run is asked for with. */
const PRODUCTION_RUN = ['--target=production', '--confirm=production'];

/** The issue paths a refused run reports, so a case states what an operator has to change. */
function targetIssuesOf(argv: readonly string[], source: NodeJS.ProcessEnv): readonly string[] {
  try {
    seedTargetOf(argv, source);
  } catch (error) {
    if (error instanceof EnvValidationError) {
      return error.issues.map((issue) => issue.path);
    }

    throw error;
  }

  throw new Error('seedTargetOf accepted a run that should have been rejected');
}

/** The issue paths a refused target reports. */
function loadIssuesOf(source: NodeJS.ProcessEnv): readonly string[] {
  try {
    loadSeedTarget(source);
  } catch (error) {
    if (error instanceof EnvValidationError) {
      return error.issues.map((issue) => issue.path);
    }

    throw error;
  }

  throw new Error('loadSeedTarget accepted an environment that should have been rejected');
}

describe('loadSeedTarget', () => {
  it('defaults to the development database, as the URL switch does', () => {
    expect(loadSeedTarget({})).toBe('development');
    expect(loadSeedTarget(DEVELOPMENT_ENV)).toBe('development');
  });

  it('names the production database for a production environment', () => {
    expect(loadSeedTarget(PRODUCTION_ENV)).toBe('production');
  });

  it('refuses the test environment, which names no seedable database', () => {
    expect(loadIssuesOf({ NODE_ENV: 'test' })).toEqual(['NODE_ENV']);
  });

  it('refuses a NODE_ENV it cannot read', () => {
    expect(loadIssuesOf({ NODE_ENV: 'staging' })).toEqual(['NODE_ENV']);
  });
});

describe('seedTargetOf', () => {
  it('seeds development by default and when the run says so', () => {
    expect(seedTargetOf([], {})).toBe('development');
    expect(seedTargetOf(['--target=development'], DEVELOPMENT_ENV)).toBe('development');
  });

  it('seeds production when the run and its environment agree and the operator confirms', () => {
    expect(seedTargetOf(PRODUCTION_RUN, PRODUCTION_ENV)).toBe('production');
  });

  it('refuses a target its environment does not name', () => {
    expect(targetIssuesOf(['--target=production'], DEVELOPMENT_ENV)).toEqual(['--target']);
    expect(targetIssuesOf(['--target=development'], PRODUCTION_ENV)).toEqual(['--target']);
  });

  it('refuses a production run with no confirmation, naming the argument it needs', () => {
    expect(targetIssuesOf(['--target=production'], PRODUCTION_ENV)).toEqual(['--confirm']);
  });

  it('refuses a confirmation that is not the word production', () => {
    expect(targetIssuesOf(['--target=production', '--confirm=yes'], PRODUCTION_ENV)).toEqual([
      '--confirm',
    ]);
    expect(targetIssuesOf(['--target=production', '--confirm='], PRODUCTION_ENV)).toEqual([
      '--confirm',
    ]);
  });

  it('refuses a confirmation handed to a development run', () => {
    expect(targetIssuesOf(['--confirm=production'], DEVELOPMENT_ENV)).toEqual(['--confirm']);
  });

  it('refuses a target it does not know', () => {
    expect(targetIssuesOf(['--target=staging'], DEVELOPMENT_ENV)).toEqual(['--target']);
  });

  it('refuses an argument that carries no value', () => {
    expect(targetIssuesOf(['--target'], DEVELOPMENT_ENV)).toEqual(['--target']);
    expect(targetIssuesOf(['--target='], DEVELOPMENT_ENV)).toEqual(['--target']);
  });

  it('refuses an argument it does not read', () => {
    expect(targetIssuesOf(['--force'], DEVELOPMENT_ENV)).toEqual(['--force']);
  });

  it('refuses the same argument given twice', () => {
    const twiceTarget = ['--target=development', '--target=development'];
    const twiceConfirm = ['--confirm=production', '--confirm=production'];

    expect(targetIssuesOf(twiceTarget, DEVELOPMENT_ENV)).toEqual(['--target']);
    expect(targetIssuesOf(twiceConfirm, PRODUCTION_ENV)).toEqual(['--confirm']);
  });

  it('refuses the test environment it cannot seed', () => {
    expect(targetIssuesOf(['--target=development'], { NODE_ENV: 'test' })).toEqual(['NODE_ENV']);
  });
});

describe('databaseLabelOf', () => {
  it('prints the host, port and database of a connection string', () => {
    const label = databaseLabelOf(
      'postgresql://postgres:postgres@localhost:5432/book_my_event?schema=public',
    );

    expect(label).toBe('localhost:5432/book_my_event');
  });

  it('leaves the credentials a connection string carries out of the label', () => {
    const label = databaseLabelOf(
      'postgresql://booker:s3cret@db.example.test:6432/book_my_event?schema=public',
    );

    expect(label).toBe('db.example.test:6432/book_my_event');
    expect(label).not.toContain('booker');
    expect(label).not.toContain('s3cret');
  });
});
