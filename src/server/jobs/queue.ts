import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { after } from "next/server";
import { db, schema } from "@/db";

export type DbExecutor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

export type EnqueueOptions = {
  runAt?: Date;
  groupKey?: string;
  maxAttempts?: number;
  executor?: DbExecutor;
};

/**
 * SOURCE OF TRUTH KEYWORDS: enqueue, job queue, outbox insert, cancelJobs, kickWorker, background job
 * WHAT:  Adds jobs to the Postgres queue (optionally inside the caller's transaction), cancels a group of
 *        queued jobs, and starts a short in-process worker run after the response.
 * WHY:   Enqueueing in the same transaction as the data (outbox) means a job exists if and only if the row
 *        it describes was committed. kickWorker makes new work start in seconds instead of at the next cron.
 * WHERE: src/server/summaries.ts, webhooks, imports, embeddings.
 */
export async function enqueue(kind: string, payload: unknown, options: EnqueueOptions = {}): Promise<string> {
  const executor = options.executor ?? db;
  const [row] = await executor
    .insert(schema.job)
    .values({
      kind,
      payload,
      runAt: options.runAt ?? new Date(),
      groupKey: options.groupKey ?? null,
      maxAttempts: options.maxAttempts ?? 8,
    })
    .returning({ id: schema.job.id });
  if (!row) throw new Error(`enqueue(${kind}) returned no row`);
  return row.id;
}

export async function cancelJobs(groupKey: string): Promise<number> {
  const rows = await db
    .update(schema.job)
    .set({ status: "canceled", finishedAt: new Date() })
    .where(and(eq(schema.job.groupKey, groupKey), inArray(schema.job.status, ["queued"])))
    .returning({ id: schema.job.id });
  return rows.length;
}

const KICK_BUDGET_MS = 25_000;

export function kickWorker(): void {
  try {
    after(runShortWorker);
  } catch {
    void runShortWorker();
  }
}

async function runShortWorker(): Promise<void> {
  const { runJobs } = await import("./runner");
  await runJobs({ budgetMs: KICK_BUDGET_MS });
}
