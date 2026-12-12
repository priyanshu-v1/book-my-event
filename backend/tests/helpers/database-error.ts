/**
 * Reads the database rule that refused an operation.
 *
 * A constraint violation does not always arrive as one tidy object. With the pg driver adapter a
 * rule enforced on the server can be reported through the driver's own error shape, and the text
 * naming the constraint — the part a test asserts on — may sit on the error, on the Prisma metadata
 * it carries, or on the driver error underneath. Walking the whole chain keeps that shape out of
 * every suite: a test asks one question, and this is the only place that knows how to answer it.
 */

interface ErrorNode {
  readonly message?: unknown;
  readonly originalMessage?: unknown;
  readonly cause?: unknown;
  readonly meta?: unknown;
  readonly driverAdapterError?: unknown;
}

/** Every message the error carries, in the order they were found. */
function describeError(error: unknown): string {
  const texts: string[] = [];
  const seen = new Set<object>();
  const queue: unknown[] = [error];

  while (queue.length > 0) {
    const current = queue.shift();

    if (typeof current !== 'object' || current === null || seen.has(current)) {
      continue;
    }

    seen.add(current);

    const node = current as ErrorNode;

    for (const text of [node.message, node.originalMessage]) {
      if (typeof text === 'string' && !texts.includes(text)) {
        texts.push(text);
      }
    }

    queue.push(node.cause, node.meta, node.driverAdapterError);
  }

  return texts.join(' | ');
}

/**
 * Runs an operation the database must refuse and returns what it failed with.
 *
 * @throws {Error} when the operation succeeds, so a test that expects a refusal cannot pass by
 * accident and the failure says why.
 */
export async function rejectionFrom(operation: () => Promise<unknown>): Promise<string> {
  let message: string | undefined;

  try {
    await operation();
  } catch (error) {
    message = describeError(error);
  }

  if (message === undefined) {
    throw new Error('the database accepted an operation that a rule should have refused');
  }

  return message;
}
