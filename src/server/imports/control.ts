import "server-only";
import { and, eq, inArray, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { cancelJobs, kickWorker, type DbExecutor } from "../jobs/queue";
import { dispatchImportItems, importGroupKey, lockImportScheduling } from "./dispatch";

const CANCELED_MESSAGE = "Canceled before it started.";

/**
 * SOURCE OF TRUTH KEYWORDS: cancelImport, retryFailedImportItems, cancel bulk import, retry failed, import controls
 * WHAT:  Cancel stops an import: its waiting jobs are canceled and every item that hasn't started becomes
 *        `canceled` (items already summarizing finish normally). Retry puts failed items back in the queue.
 * WHY:   Cancelling the queued jobs first (cancelJobs never touches a claimed job) means an item is either
 *        canceled or finishes, never both. Both functions check ownership and return false otherwise.
 * WHERE: src/app/app/import/actions.ts.
 */
export async function cancelImport(userId: string, importId: string): Promise<boolean> {
  const job = await ownedActiveImport(userId, importId);
  if (!job) return false;
  await cancelJobs(importGroupKey(importId));
  await db.transaction(async (tx) => {
    await lockImportScheduling(tx);
    const canceled = await cancelUnstartedItems(tx, importId);
    await tx
      .update(schema.importJob)
      .set({ status: "canceled", skipped: sql`${schema.importJob.skipped} + ${canceled}`, completedAt: new Date(), updatedAt: new Date() })
      .where(eq(schema.importJob.id, importId));
    await dispatchImportItems(tx);
  });
  kickWorker();
  return true;
}

async function ownedActiveImport(userId: string, importId: string) {
  const [job] = await db
    .select({ id: schema.importJob.id })
    .from(schema.importJob)
    .where(and(eq(schema.importJob.id, importId), eq(schema.importJob.userId, userId), inArray(schema.importJob.status, ["queued", "running"])));
  return job ?? null;
}

async function cancelUnstartedItems(tx: DbExecutor, importId: string): Promise<number> {
  const canceledJobItems = tx
    .select({ itemId: sql<string>`(${schema.job.payload} ->> 'itemId')::uuid` })
    .from(schema.job)
    .where(and(eq(schema.job.groupKey, importGroupKey(importId)), eq(schema.job.status, "canceled")));
  const rows = await tx
    .update(schema.importItem)
    .set({ status: "canceled", errorCode: "canceled", errorMessage: CANCELED_MESSAGE, updatedAt: new Date() })
    .where(
      and(
        eq(schema.importItem.jobId, importId),
        or(
          eq(schema.importItem.status, "queued"),
          and(eq(schema.importItem.status, "running"), inArray(schema.importItem.id, canceledJobItems)),
        ),
      ),
    )
    .returning({ id: schema.importItem.id });
  return rows.length;
}

export async function retryFailedImportItems(userId: string, importId: string): Promise<number> {
  const retried = await db.transaction(async (tx) => {
    await lockImportScheduling(tx);
    const items = await tx
      .update(schema.importItem)
      .set({ status: "queued", attempts: 0, errorCode: null, errorMessage: null, updatedAt: new Date() })
      .where(and(eq(schema.importItem.jobId, importId), eq(schema.importItem.userId, userId), eq(schema.importItem.status, "failed")))
      .returning({ id: schema.importItem.id });
    if (items.length === 0) return 0;
    await tx
      .update(schema.importJob)
      .set({ status: "running", failed: sql`${schema.importJob.failed} - ${items.length}`, completedAt: null, updatedAt: new Date() })
      .where(and(eq(schema.importJob.id, importId), eq(schema.importJob.userId, userId)));
    await dispatchImportItems(tx);
    return items.length;
  });
  if (retried > 0) kickWorker();
  return retried;
}
