import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { ImportItemStatus, ImportJobRow } from "@/db/schema";
import { emitEvent } from "../events";
import type { DbExecutor } from "../jobs/queue";
import { dispatchImportItems, lockImportScheduling } from "./dispatch";

export type TerminalItemStatus = Exclude<ImportItemStatus, "queued" | "running">;

export type ItemOutcome = {
  status: TerminalItemStatus;
  summaryId?: string | null;
  errorCode?: string | null;
  errorMessage?: string | null;
};

type CounterDelta = { succeeded: number; failed: number; skipped: number };

const OVER_QUOTA_MESSAGE = "Skipped: today's summary limit was reached. It resets at midnight UTC.";

/**
 * SOURCE OF TRUTH KEYWORDS: finishImportItem, import progress, import counters, import.completed, over_quota, job completion
 * WHAT:  Records an item's final status and, in the same transaction, bumps the import's counters, marks
 *        the import completed (emitting `import.completed`) when every item is final, and refills worker slots.
 *        On `over_quota` every item still waiting in that import is marked over_quota too.
 * WHY:   The status change is guarded on `running`, so a job delivered twice can't count an item twice, and
 *        counters, completion and the event commit together or not at all.
 * WHERE: worker.ts (import.item handler).
 */
export async function finishImportItem(itemId: string, outcome: ItemOutcome): Promise<void> {
  await db.transaction(async (tx) => {
    await lockImportScheduling(tx);
    const [item] = await tx
      .update(schema.importItem)
      .set({ ...outcome, updatedAt: new Date() })
      .where(and(eq(schema.importItem.id, itemId), eq(schema.importItem.status, "running")))
      .returning({ jobId: schema.importItem.jobId });
    if (!item) return;
    const delta = deltaFor(outcome.status);
    if (outcome.status === "over_quota") delta.skipped += await skipWaitingItems(tx, item.jobId);
    await applyProgress(tx, item.jobId, delta);
    await dispatchImportItems(tx);
  });
}

async function skipWaitingItems(tx: DbExecutor, jobId: string): Promise<number> {
  const rows = await tx
    .update(schema.importItem)
    .set({ status: "over_quota", errorCode: "quota_exceeded", errorMessage: OVER_QUOTA_MESSAGE, updatedAt: new Date() })
    .where(and(eq(schema.importItem.jobId, jobId), eq(schema.importItem.status, "queued")))
    .returning({ id: schema.importItem.id });
  return rows.length;
}

function deltaFor(status: TerminalItemStatus): CounterDelta {
  if (status === "succeeded") return { succeeded: 1, failed: 0, skipped: 0 };
  if (status === "failed") return { succeeded: 0, failed: 1, skipped: 0 };
  return { succeeded: 0, failed: 0, skipped: 1 };
}

/**
 * SOURCE OF TRUTH KEYWORDS: applyImportProgress, import counters, completeImport, import.completed event
 * WHAT:  Adds a counter delta to an import and completes it (with the event) once every item is final.
 * WHY:   One place owns "is this import done?", shared by item results, creation (all duplicates) and retry.
 * WHERE: finishImportItem() above, create.ts, control.ts.
 */
export async function applyProgress(tx: DbExecutor, jobId: string, delta: CounterDelta): Promise<void> {
  const [job] = await tx
    .update(schema.importJob)
    .set({
      succeeded: sql`${schema.importJob.succeeded} + ${delta.succeeded}`,
      failed: sql`${schema.importJob.failed} + ${delta.failed}`,
      skipped: sql`${schema.importJob.skipped} + ${delta.skipped}`,
      updatedAt: new Date(),
    })
    .where(eq(schema.importJob.id, jobId))
    .returning();
  if (job && job.succeeded + job.failed + job.skipped >= job.total) await completeImport(tx, job);
}

async function completeImport(tx: DbExecutor, job: ImportJobRow): Promise<void> {
  const [completed] = await tx
    .update(schema.importJob)
    .set({ status: "completed", completedAt: new Date() })
    .where(and(eq(schema.importJob.id, job.id), inArray(schema.importJob.status, ["queued", "running"])))
    .returning();
  if (!completed) return;
  await emitEvent(tx, {
    type: "import.completed",
    userId: completed.userId,
    data: {
      id: completed.id,
      source_kind: completed.sourceKind,
      source_label: completed.sourceLabel,
      feed_url: completed.feedUrl,
      total: completed.total,
      succeeded: completed.succeeded,
      failed: completed.failed,
      skipped: completed.skipped,
      created_at: completed.createdAt.toISOString(),
      completed_at: completed.completedAt?.toISOString() ?? null,
    },
  });
}
