import "server-only";
import { and, asc, eq, inArray, lte, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { JobRow } from "@/db/schema";
import "./handlers";
import { handlerFor, PermanentJobError } from "./registry";

const BATCH_SIZE = 5;
const LEASE_SECONDS = 120;
const BASE_BACKOFF_MS = 30_000;
const MAX_BACKOFF_MS = 6 * 60 * 60 * 1000;
const MAX_ERROR_LENGTH = 1000;

export type RunSummary = { claimed: number; done: number; retried: number; failed: number };

/**
 * SOURCE OF TRUTH KEYWORDS: runJobs, job worker, claimJobs, FOR UPDATE SKIP LOCKED, lease, backoff, retries
 * WHAT:  Claims ready jobs in small batches, runs their handlers, and records done / retry / failed until
 *        the time budget runs out.
 * WHY:   SKIP LOCKED lets many workers (cron + kicks) run at once without double-processing; the lease
 *        returns jobs from crashed workers; exponential backoff with jitter spreads retries.
 * WHERE: src/app/api/jobs/run/route.ts (cron) and kickWorker() in queue.ts.
 */
export async function runJobs({ budgetMs }: { budgetMs: number }): Promise<RunSummary> {
  const deadline = Date.now() + budgetMs;
  const summary: RunSummary = { claimed: 0, done: 0, retried: 0, failed: 0 };
  while (Date.now() < deadline) {
    const jobs = await claimJobs();
    if (jobs.length === 0) break;
    summary.claimed += jobs.length;
    const outcomes = await Promise.all(jobs.map(runOne));
    for (const outcome of outcomes) summary[outcome] += 1;
  }
  return summary;
}

async function claimJobs(): Promise<JobRow[]> {
  const now = new Date();
  const ready = db
    .select({ id: schema.job.id })
    .from(schema.job)
    .where(
      or(
        and(eq(schema.job.status, "queued"), lte(schema.job.runAt, now)),
        and(eq(schema.job.status, "running"), lte(schema.job.lockedUntil, now)),
      ),
    )
    .orderBy(asc(schema.job.runAt))
    .limit(BATCH_SIZE)
    .for("update", { skipLocked: true });
  return db
    .update(schema.job)
    .set({
      status: "running",
      attempts: sql`${schema.job.attempts} + 1`,
      lockedUntil: sql`now() + make_interval(secs => ${LEASE_SECONDS})`,
    })
    .where(inArray(schema.job.id, ready))
    .returning();
}

type Outcome = "done" | "retried" | "failed";

async function runOne(job: JobRow): Promise<Outcome> {
  try {
    await execute(job);
    await db.update(schema.job).set({ status: "done", finishedAt: new Date(), lockedUntil: null, lastError: null }).where(eq(schema.job.id, job.id));
    return "done";
  } catch (error) {
    return recordFailure(job, error);
  }
}

async function execute(job: JobRow): Promise<void> {
  const handler = handlerFor(job.kind);
  if (!handler) throw new PermanentJobError(`No handler registered for job kind "${job.kind}"`);
  await handler(job.payload, { jobId: job.id, attempt: job.attempts, maxAttempts: job.maxAttempts });
}

async function recordFailure(job: JobRow, error: unknown): Promise<Outcome> {
  const message = (error instanceof Error ? error.message : String(error)).slice(0, MAX_ERROR_LENGTH);
  const permanent = error instanceof PermanentJobError || job.attempts >= job.maxAttempts;
  if (!permanent) console.warn(`[jobs] ${job.kind} ${job.id} attempt ${job.attempts} failed: ${message}`);
  else console.error(`[jobs] ${job.kind} ${job.id} failed permanently: ${message}`);
  await db
    .update(schema.job)
    .set(
      permanent
        ? { status: "failed", finishedAt: new Date(), lockedUntil: null, lastError: message }
        : { status: "queued", runAt: nextRunAt(job.attempts), lockedUntil: null, lastError: message },
    )
    .where(eq(schema.job.id, job.id));
  return permanent ? "failed" : "retried";
}

function nextRunAt(attempt: number): Date {
  const backoff = Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * 2 ** (attempt - 1));
  const jitter = Math.random() * backoff * 0.2;
  return new Date(Date.now() + backoff + jitter);
}
