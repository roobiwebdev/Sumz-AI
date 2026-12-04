import "server-only";
import { and, desc, eq, gte } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { ImportItemRow } from "@/db/schema";
import { JOB_KINDS } from "../jobs/kinds";
import { kickWorker } from "../jobs/queue";
import { registerHandler, type JobContext } from "../jobs/registry";
import { summarizeArticle, type SummarizeFailureCode, type SummarizeResult } from "../summaries";
import { finishImportItem, type ItemOutcome } from "./progress";

const TRANSIENT_CODES: ReadonlySet<SummarizeFailureCode> = new Set(["ai_busy", "ai_unavailable", "fetch_failed"]);
const INTERNAL_ERROR_MESSAGE = "Something went wrong on our side while importing this link.";

type FailedResult = Extract<SummarizeResult, { ok: false }>;

class TransientImportError extends Error {}

/**
 * SOURCE OF TRUTH KEYWORDS: import.item handler, import worker, summarize import item, transient retry, permanent failure
 * WHAT:  Summarizes one import item through summarizeArticle({ channel: "import" }) and records the result.
 *        Busy/unavailable AI and fetch failures are retried by the job runner's backoff (the item keeps its
 *        slot); unsafe, non-HTML or text-less pages fail at once; quota_exceeded stops the rest of the import.
 * WHY:   The runner owns retries and leases; this handler only decides what each outcome means for the item.
 *        On the last attempt it always records a final status so a slot is never left held. A retry first
 *        looks for a summary an earlier attempt already saved (e.g. the worker died after saving), so
 *        at-least-once delivery doesn't summarize, or charge for, the same link twice.
 * WHERE: Registered for JOB_KINDS.importItem; imported by src/server/jobs/handlers.ts.
 */
async function runImportItem({ itemId }: { itemId: string }, context: JobContext): Promise<void> {
  const [item] = await db.select().from(schema.importItem).where(eq(schema.importItem.id, itemId));
  if (!item || item.status !== "running") return;
  await db.update(schema.importItem).set({ attempts: context.attempt, updatedAt: new Date() }).where(eq(schema.importItem.id, itemId));
  const outcome = (await earlierSummary(item, context)) ?? (await summarizeOrRetry(item, context));
  await finishImportItem(itemId, outcome);
  kickWorker();
}

async function earlierSummary(item: ImportItemRow, context: JobContext): Promise<ItemOutcome | null> {
  if (context.attempt === 1) return null;
  const [saved] = await db
    .select({ id: schema.summary.id })
    .from(schema.summary)
    .where(and(eq(schema.summary.userId, item.userId), eq(schema.summary.url, item.url), gte(schema.summary.createdAt, item.createdAt)))
    .orderBy(desc(schema.summary.createdAt))
    .limit(1);
  return saved ? { status: "succeeded", summaryId: saved.id, errorCode: null, errorMessage: null } : null;
}

async function summarizeOrRetry(item: { id: string; userId: string; url: string }, context: JobContext): Promise<ItemOutcome> {
  const isLastAttempt = context.attempt >= context.maxAttempts;
  let result: SummarizeResult;
  try {
    result = await summarizeArticle({ userId: item.userId, channel: "import", url: item.url });
  } catch (error) {
    if (!isLastAttempt) throw error;
    console.error(`[import] item ${item.id} crashed on its last attempt`, error);
    return { status: "failed", errorCode: "internal_error", errorMessage: INTERNAL_ERROR_MESSAGE };
  }
  if (result.ok) return { status: "succeeded", summaryId: result.summary.id, errorCode: null, errorMessage: null };
  if (TRANSIENT_CODES.has(result.code) && !isLastAttempt) await deferRetry(item.id, result);
  return failureOutcome(result);
}

async function deferRetry(itemId: string, result: FailedResult): Promise<never> {
  await db
    .update(schema.importItem)
    .set({ errorCode: result.code, errorMessage: result.error, updatedAt: new Date() })
    .where(eq(schema.importItem.id, itemId));
  throw new TransientImportError(`${result.code}: ${result.error}`);
}

function failureOutcome(result: FailedResult): ItemOutcome {
  const status = result.code === "quota_exceeded" ? "over_quota" : "failed";
  return { status, errorCode: result.code, errorMessage: result.error };
}

registerHandler(JOB_KINDS.importItem, z.object({ itemId: z.string().uuid() }), runImportItem);
