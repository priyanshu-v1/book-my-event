import {
  EnvValidationError,
  loadSeedTarget,
  type EnvIssue,
  type SeedTarget,
} from '../src/config/env.js';

/**
 * Which database a seed run writes to, and the guard that keeps production out of reach by accident.
 *
 * The run says what it is targeting — `--target=development` or `--target=production` — and the
 * environment it runs in has to agree, because the connection itself comes from the environment:
 * `NODE_ENV` is what resolves the URL the seed's client is built with. A development environment,
 * which names the development database, can therefore never be talked into writing to the production
 * one, however the arguments are spelled.
 *
 * Production takes a second, deliberate step: the operator has to type `--confirm=production`. That
 * word is read from the arguments of the run alone. An environment variable could be left behind by a
 * deployment's configuration, and a word inside a script would make running the script the whole
 * confirmation, so neither is accepted — which is also what keeps production seeding out of any
 * deployment step that is not a person typing the command.
 *
 * Every rule is checked before the first writer is called, so a refused run touches no row, and each
 * refusal is an `EnvValidationError` naming the argument or variable an operator has to fix — the
 * same error a refused environment reports through.
 */

/** The word an operator types to confirm a production run. */
const PRODUCTION_CONFIRMATION = 'production';

/** The command a production run is asked for with, quoted by the refusal that needs it. */
const PRODUCTION_SEED_COMMAND = 'npm run seed:production -- --confirm=production';

/** The targets a run may name, and the words a refusal lists. */
const SEED_TARGETS: readonly SeedTarget[] = ['development', 'production'];

/** The target an argument names, and the confirmation it carries, exactly as they were read. */
interface SeedArguments {
  readonly target?: string;
  readonly confirm?: string;
}

/**
 * The database this run seeds, once every rule that keeps a production write deliberate has passed.
 *
 * The environment's own target is the default, so `--target` states what the run is about rather than
 * changing it; a target that disagrees with the environment is refused instead of believed.
 *
 * @throws {EnvValidationError} when an argument is unusable, when the target disagrees with the
 * environment, or when a production run carries no confirmation.
 */
export function seedTargetOf(
  argv: readonly string[],
  source: NodeJS.ProcessEnv = process.env,
): SeedTarget {
  const { target: requested, confirm } = argumentsOf(argv);
  const environmentTarget = loadSeedTarget(source);

  if (requested !== undefined && !isSeedTarget(requested)) {
    throw new EnvValidationError([
      {
        path: '--target',
        message: `--target must be ${SEED_TARGETS.join(' or ')}, not "${requested}"`,
      },
    ]);
  }

  const target = requested ?? environmentTarget;

  if (target !== environmentTarget) {
    throw new EnvValidationError([
      {
        path: '--target',
        message: `--target=${target} needs NODE_ENV=${target}, which is ${environmentTarget}`,
      },
    ]);
  }

  assertProductionIsConfirmed(target, confirm);

  return target;
}

/**
 * The database a run writes to, spelled for a message: host, port and database name.
 *
 * The credentials a connection string may carry are deliberately left out, because this line is
 * printed and read by an operator. The URL is already validated as a PostgreSQL connection string, so
 * it parses.
 */
export function databaseLabelOf(databaseUrl: string): string {
  const url = new URL(databaseUrl);

  return `${url.host}${url.pathname}`;
}

/** The two arguments a seed run reads, or the issues that say why they cannot be read. */
function argumentsOf(argv: readonly string[]): SeedArguments {
  const issues: EnvIssue[] = [];
  let target: string | undefined;
  let confirm: string | undefined;

  for (const argument of argv) {
    const [flag, value] = splitArgument(argument);

    if (flag !== '--target' && flag !== '--confirm') {
      issues.push({
        path: argument,
        message: 'unrecognised seed argument: the seed reads --target and --confirm only',
      });
      continue;
    }

    if (value === undefined || value === '') {
      issues.push({ path: flag, message: `${flag} needs a value, spelled ${flag}=<value>` });
      continue;
    }

    if (flag === '--target') {
      if (target === undefined) target = value;
      else issues.push({ path: flag, message: `${flag} is given more than once` });
      continue;
    }

    if (confirm === undefined) confirm = value;
    else issues.push({ path: flag, message: `${flag} is given more than once` });
  }

  if (issues.length > 0) {
    throw new EnvValidationError(issues);
  }

  return { target, confirm };
}

/** An argument split into the flag it starts with and the value after `=`, if it carries one. */
function splitArgument(argument: string): [string, string | undefined] {
  const equals = argument.indexOf('=');

  return equals === -1
    ? [argument, undefined]
    : [argument.slice(0, equals), argument.slice(equals + 1)];
}

function isSeedTarget(value: string): value is SeedTarget {
  return SEED_TARGETS.some((target) => target === value);
}

/**
 * The second step a production run needs: a confirmation the operator typed.
 *
 * A confirmation handed to a development run is refused rather than ignored, so the argument can
 * never look like it was already given when a production run is attempted.
 */
function assertProductionIsConfirmed(target: SeedTarget, confirm: string | undefined): void {
  if (target !== 'production') {
    if (confirm !== undefined) {
      throw new EnvValidationError([
        { path: '--confirm', message: '--confirm is only read with --target=production' },
      ]);
    }

    return;
  }

  if (confirm === undefined) {
    throw new EnvValidationError([
      {
        path: '--confirm',
        message: `production seeding needs an explicit confirmation: ${PRODUCTION_SEED_COMMAND}`,
      },
    ]);
  }

  if (confirm !== PRODUCTION_CONFIRMATION) {
    throw new EnvValidationError([
      {
        path: '--confirm',
        message: `--confirm=production is required to seed production, not "${confirm}"`,
      },
    ]);
  }
}
