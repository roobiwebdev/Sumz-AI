import "server-only";
import type { z } from "zod";

export type JobContext = { jobId: string; attempt: number; maxAttempts: number };

type Handler = (payload: unknown, context: JobContext) => Promise<void>;

export class PermanentJobError extends Error {}

const handlers = new Map<string, Handler>();

/**
 * SOURCE OF TRUTH KEYWORDS: registerHandler, job handler, job kinds, PermanentJobError, retryable job error
 * WHAT:  The map from a job kind to its payload schema and handler, plus the error type for "never retry".
 * WHY:   Payloads are JSON from the database, so every handler validates its input with Zod before running.
 *        A handler throws PermanentJobError when retrying cannot help (bad payload, row deleted, 4xx).
 * WHERE: Feature modules register handlers; src/server/jobs/handlers.ts imports them; runner.ts runs them.
 */
export function registerHandler<Schema extends z.ZodType>(
  kind: string,
  schema: Schema,
  run: (payload: z.infer<Schema>, context: JobContext) => Promise<void>,
): void {
  handlers.set(kind, async (payload, context) => {
    const parsed = schema.safeParse(payload);
    if (!parsed.success) throw new PermanentJobError(`Invalid ${kind} payload: ${parsed.error.message}`);
    await run(parsed.data, context);
  });
}

export function handlerFor(kind: string): Handler | undefined {
  return handlers.get(kind);
}

