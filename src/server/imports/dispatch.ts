import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { schema } from "@/db";
import { JOB_KINDS } from "../jobs/kinds";
import { enqueue, type DbExecutor } from "../jobs/queue";

export const IMPORT_SLOTS_PER_USER = 3;
export const IMPORT_SLOTS_GLOBAL = 8;
export const IMPORT_ITEM_MAX_ATTEMPTS = 3;

const dispatchRow = z.object({ id: z.string(), job_id: z.string() });

/**
 * SOURCE OF TRUTH KEYWORDS: dispatchImportItems, import concurrency, import slots, per-user limit, global limit, fair scheduling
 * WHAT:  Moves waiting import items into free worker slots: marks them `running` and enqueues one
 *        `import.item` job each, never more than 3 running per user or 8 in total, round-robin across users.
 * WHY:   Enqueueing all 50 links at once would let one import hog OpenAI and the worker. A slot is only
 *        handed out here, under one advisory lock, and freed when an item ends, which re-runs this
 *        function in the same transaction. So the limits hold without changing the generic job runner.
 * WHERE: create.ts (new import), progress.ts (an item finished), control.ts (cancel, retry).
 */
export async function dispatchImportItems(tx: DbExecutor): Promise<number> {
  await lockImportScheduling(tx);
  const picked = await pickItems(tx);
  if (picked.length === 0) return 0;
  await tx
    .update(schema.importItem)
    .set({ status: "running", updatedAt: new Date() })
    .where(inArray(schema.importItem.id, picked.map((row) => row.id)));
  await tx
    .update(schema.importJob)
    .set({ status: "running", updatedAt: new Date() })
    .where(and(inArray(schema.importJob.id, [...new Set(picked.map((row) => row.job_id))]), eq(schema.importJob.status, "queued")));
  for (const row of picked) {
    await enqueue(JOB_KINDS.importItem, { itemId: row.id }, { executor: tx, groupKey: importGroupKey(row.job_id), maxAttempts: IMPORT_ITEM_MAX_ATTEMPTS });
  }
  return picked.length;
}

/**
 * SOURCE OF TRUTH KEYWORDS: lockImportScheduling, import advisory lock, deadlock avoidance, import transitions
 * WHAT:  Takes the transaction-scoped lock that serialises every import status change.
 * WHY:   Item transitions and dispatch touch the same rows; taking this lock first in every import
 *        transaction gives them one lock order, so they queue instead of deadlocking. Re-entrant per tx.
 * WHERE: Start of every transaction in src/server/imports/* that changes item status.
 */
export async function lockImportScheduling(tx: DbExecutor): Promise<void> {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext('import:dispatch'))`);
}

async function pickItems(tx: DbExecutor) {
  const result = await tx.execute(sql`
    with running as (
      select user_id, count(*)::int as n from import_item where status = 'running' group by user_id
    ),
    free as (
      select greatest(0, ${IMPORT_SLOTS_GLOBAL} - coalesce(sum(n), 0))::int as slots from running
    ),
    ranked as (
      select i.id, i.job_id, i.user_id,
             row_number() over (partition by i.user_id order by j.created_at, i.position) as rank
      from import_item i
      join import_job j on j.id = i.job_id
      where i.status = 'queued' and j.status in ('queued', 'running')
    )
    select r.id, r.job_id
    from ranked r
    left join running on running.user_id = r.user_id
    where r.rank <= ${IMPORT_SLOTS_PER_USER} - coalesce(running.n, 0)
    order by r.rank, r.user_id
    limit (select slots from free)
  `);
  return z.array(dispatchRow).parse(result.rows);
}

/**
 * SOURCE OF TRUTH KEYWORDS: importGroupKey, import job group, cancelJobs group key
 * WHAT:  The job-queue group key shared by every `import.item` job of one import.
 * WHY:   cancelJobs(groupKey) cancels an import's waiting jobs in one statement.
 * WHERE: dispatchImportItems(), control.ts.
 */
export function importGroupKey(importId: string): string {
  return `import:${importId}`;
}
