import "server-only";
import { embedMany } from "ai";
import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { AiNotConfiguredError, embeddingModel } from "../ai";
import { JOB_KINDS } from "../jobs/kinds";
import { enqueue, kickWorker } from "../jobs/queue";
import { PermanentJobError, registerHandler } from "../jobs/registry";
import { recordUsageNow, startTimer } from "../telemetry";
import { chunkSummary, type Chunk } from "./chunking";

const EMBED_TIMEOUT_MS = 60_000;

type IndexableSummary = { id: string; userId: string; title: string | null; content: string; articleText: string | null };

/**
 * SOURCE OF TRUTH KEYWORDS: embedSummary, summary.embed job, indexing, embeddings, indexed_at, reindex, embedTexts
 * WHAT:  Chunks one summary (summary text + article text), embeds every chunk, swaps the summary's chunks
 *        in one transaction and stamps `summary.indexed_at`. Records one `embed` row on the usage ledger.
 * WHY:   Runs as a background job so saving a summary never waits on embeddings; replacing chunks in a
 *        transaction makes re-indexing idempotent. A deleted summary is a permanent failure (no retry).
 * WHERE: Registered for JOB_KINDS.summaryEmbed (enqueued by summarizeArticle and the backfill sweep).
 */
export async function embedSummary(summaryId: string): Promise<void> {
  const summary = await loadIndexable(summaryId);
  if (!summary) throw new PermanentJobError(`summary ${summaryId} no longer exists`);
  const chunks = chunkSummary(summary);
  const embedded = await embedChunks(summary, chunks);
  await replaceChunks(summary, chunks, embedded);
}

registerHandler(JOB_KINDS.summaryEmbed, z.object({ summaryId: z.string().uuid() }), ({ summaryId }) => embedSummary(summaryId));

async function loadIndexable(summaryId: string): Promise<IndexableSummary | null> {
  const [row] = await db
    .select({
      id: schema.summary.id,
      userId: schema.summary.userId,
      title: schema.summary.title,
      content: schema.summary.content,
      articleText: schema.summary.articleText,
    })
    .from(schema.summary)
    .where(eq(schema.summary.id, summaryId));
  return row ?? null;
}

async function embedChunks(summary: IndexableSummary, chunks: Chunk[]): Promise<number[][]> {
  const values = chunks.map((chunk) => (summary.title ? `${summary.title}\n\n${chunk.text}` : chunk.text));
  return embedTexts(values, { userId: summary.userId, channel: "system" });
}

/**
 * SOURCE OF TRUTH KEYWORDS: embedTexts, embedMany wrapper, query embedding, embed usage, embedding cost
 * WHAT:  Embeds strings with the configured embedding model and writes one `embed` ledger row (ok/error).
 * WHY:   Indexing and chat retrieval both pay for embeddings; one wrapper keeps cost tracking identical.
 * WHERE: embedSummary() here; searchLibrary() in src/server/chat/search.ts.
 */
export async function embedTexts(values: string[], owner: { userId: string; channel: "system" | "web" }): Promise<number[][]> {
  const timer = startTimer();
  try {
    const { model, modelId } = embeddingModel();
    const result = await embedMany({ model, values, maxRetries: 1, abortSignal: AbortSignal.timeout(EMBED_TIMEOUT_MS) });
    await recordUsageNow({ op: "embed", ...owner, status: "ok", model: modelId, inputTokens: result.usage.tokens, llmMs: timer.total(), totalMs: timer.total(), meta: { values: values.length } });
    return result.embeddings;
  } catch (error) {
    await recordUsageNow({ op: "embed", ...owner, status: "error", errorCode: error instanceof AiNotConfiguredError ? "not_configured" : "ai_unavailable", totalMs: timer.total() });
    if (error instanceof AiNotConfiguredError) throw new PermanentJobError(error.message);
    throw error;
  }
}

async function replaceChunks(summary: IndexableSummary, chunks: Chunk[], embeddings: number[][]): Promise<void> {
  const rows = chunks.flatMap((chunk, index) => {
    const embedding = embeddings[index];
    return embedding ? [{ ...chunk, embedding, summaryId: summary.id, userId: summary.userId }] : [];
  });
  await db.transaction(async (tx) => {
    await tx.delete(schema.summaryChunk).where(eq(schema.summaryChunk.summaryId, summary.id));
    if (rows.length > 0) await tx.insert(schema.summaryChunk).values(rows);
    await tx.update(schema.summary).set({ indexedAt: new Date() }).where(eq(schema.summary.id, summary.id));
  });
}

/**
 * SOURCE OF TRUTH KEYWORDS: enqueueUnindexedSummaries, backfill, sweep, indexed_at IS NULL, reindex library
 * WHAT:  Queues a `summary.embed` job for up to `limit` summaries that have never been indexed and have no
 *        embed job already queued or running, then kicks the worker.
 * WHY:   Summaries saved before chat existed (or whose embed job failed for good) still become searchable.
 *        Safe to call repeatedly from a cron or an admin button: it never double-queues a summary.
 * WHERE: POST /api/chat/reindex (admin), future cron/admin tooling.
 */
export async function enqueueUnindexedSummaries(limit: number): Promise<number> {
  const pending = await db
    .select({ id: schema.summary.id, userId: schema.summary.userId })
    .from(schema.summary)
    .where(and(isNull(schema.summary.indexedAt), sql`not exists (${activeEmbedJobFor(schema.summary.id)})`))
    .orderBy(schema.summary.createdAt)
    .limit(limit);
  for (const row of pending) {
    await enqueue(JOB_KINDS.summaryEmbed, { summaryId: row.id }, { groupKey: `user:${row.userId}` });
  }
  if (pending.length > 0) kickWorker();
  return pending.length;
}

function activeEmbedJobFor(summaryId: typeof schema.summary.id) {
  return db
    .select({ one: sql`1` })
    .from(schema.job)
    .where(
      and(
        eq(schema.job.kind, JOB_KINDS.summaryEmbed),
        sql`${schema.job.status} in ('queued', 'running')`,
        sql`${schema.job.payload}->>'summaryId' = ${summaryId}::text`,
      ),
    );
}
