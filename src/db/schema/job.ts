import { sql } from "drizzle-orm";
import { index, integer, jsonb, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const jobStatus = pgEnum("job_status", ["queued", "running", "done", "failed", "canceled"]);

/**
 * SOURCE OF TRUTH KEYWORDS: job, job queue, outbox, background work, retries, lease, SKIP LOCKED
 * WHAT:  A durable background job: kind, JSON payload, attempts, next run time and a lease.
 * WHY:   Webhook deliveries, bulk imports and embeddings must survive crashes and retry with backoff.
 *        A Postgres outbox needs no new infrastructure and commits in the same transaction as the data.
 * WHERE: src/server/jobs/*.
 */
export const job = pgTable(
  "job",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: text("kind").notNull(),
    payload: jsonb("payload").$type<unknown>().notNull(),
    status: jobStatus("status").notNull().default("queued"),
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(8),
    runAt: timestamp("run_at", { withTimezone: true }).notNull().defaultNow(),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
    lastError: text("last_error"),
    groupKey: text("group_key"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [
    index("job_ready_idx").on(t.runAt).where(sql`${t.status} in ('queued', 'running')`),
    index("job_kind_status_idx").on(t.kind, t.status),
    index("job_group_idx").on(t.groupKey),
  ],
);

export type JobRow = typeof job.$inferSelect;
