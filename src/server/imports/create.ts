import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { isImportable, previewLinkList, type ImportableEntry } from "@/lib/import-input";
import { normalizeUrl } from "@/lib/url-normalize";
import { serverEnv } from "../env";
import { kickWorker } from "../jobs/queue";
import { hitRateLimit } from "../rate-limit";
import { dispatchImportItems, lockImportScheduling } from "./dispatch";
import { fetchFeed, type FeedEntry } from "./feed";
import { applyProgress } from "./progress";

const CREATE_LIMIT_PER_HOUR = 20;
const MAX_LABEL_LENGTH = 120;
const DUPLICATE_MESSAGE = "Already in your library.";
const IN_PROGRESS_MESSAGE = "Already being imported.";

export type CreateImportResult = { ok: true; id: string } | { ok: false; error: string };

export type FeedPreview =
  | { ok: true; feedUrl: string; title: string | null; entries: (FeedEntry & { duplicate: boolean })[] }
  | { ok: false; error: string };

type KnownUrls = Map<string, string | null>;
type ImportSource = { sourceKind: "urls" | "feed"; sourceLabel: string; feedUrl: string | null };

/**
 * SOURCE OF TRUTH KEYWORDS: createLinkImport, createFeedImport, previewFeedImport, knownImportUrls, bulk import create, dedupe history
 * WHAT:  Creates an import from pasted links or a feed: re-parses the input with previewLinkList, drops
 *        repeats within the batch, stores links already in the library (or already importing) as
 *        `skipped_duplicate`, then hands out worker slots in the same transaction and kicks the worker.
 * WHY:   The server never trusts the browser's preview; it re-runs the same pure parser against the real
 *        history. Creating and dispatching together means the first summaries start within seconds.
 * WHERE: src/app/app/import/actions.ts.
 */
export async function createLinkImport(userId: string, text: string): Promise<CreateImportResult> {
  const known = await knownImportUrls(userId);
  const preview = previewLinkList(text, { maxItems: serverEnv.IMPORT_MAX_ITEMS, known });
  const items = preview.entries.filter(isImportable);
  const label = `${items.length} ${items.length === 1 ? "link" : "links"}`;
  return createImport(userId, { sourceKind: "urls", sourceLabel: label, feedUrl: null }, items, known);
}

export async function createFeedImport(userId: string, feedUrl: string, limit: number): Promise<CreateImportResult> {
  const feed = await fetchFeed(feedUrl, Math.min(limit, serverEnv.IMPORT_MAX_ITEMS));
  if (!feed.ok) return { ok: false, error: feed.error };
  const known = await knownImportUrls(userId);
  const preview = previewLinkList(feed.entries.map((entry) => entry.url).join("\n"), { maxItems: serverEnv.IMPORT_MAX_ITEMS, known });
  const label = (feed.title ?? new URL(feed.feedUrl).hostname).slice(0, MAX_LABEL_LENGTH);
  return createImport(userId, { sourceKind: "feed", sourceLabel: label, feedUrl: feed.feedUrl }, preview.entries.filter(isImportable), known);
}

export async function previewFeedImport(userId: string, feedUrl: string, limit: number): Promise<FeedPreview> {
  const feed = await fetchFeed(feedUrl, Math.min(limit, serverEnv.IMPORT_MAX_ITEMS));
  if (!feed.ok) return { ok: false, error: feed.error };
  const known = await knownImportUrls(userId);
  const entries = feed.entries.map((entry) => ({ ...entry, duplicate: known.has(normalizeUrl(entry.url) ?? entry.url) }));
  return { ok: true, feedUrl: feed.feedUrl, title: feed.title, entries };
}

/**
 * SOURCE OF TRUTH KEYWORDS: knownImportUrls, library urls, normalized history, duplicate detection
 * WHAT:  The user's normalized summary URLs (mapped to the summary id) plus links waiting or running in
 *        another import (mapped to null).
 * WHY:   Duplicates are judged on the normalized key, so tracking tags or a trailing slash don't cause a
 *        second (paid) summary.
 * WHERE: create functions above; src/app/app/import/page.tsx sends the keys to the form for its live preview.
 */
export async function knownImportUrls(userId: string): Promise<KnownUrls> {
  const [summaries, active] = await Promise.all([
    db.select({ id: schema.summary.id, url: schema.summary.url }).from(schema.summary).where(eq(schema.summary.userId, userId)),
    db
      .select({ normalizedUrl: schema.importItem.normalizedUrl })
      .from(schema.importItem)
      .where(and(eq(schema.importItem.userId, userId), inArray(schema.importItem.status, ["queued", "running"]))),
  ]);
  const known: KnownUrls = new Map(active.map((row) => [row.normalizedUrl, null]));
  for (const row of summaries) known.set(normalizeUrl(row.url) ?? row.url, row.id);
  return known;
}

async function createImport(userId: string, source: ImportSource, items: ImportableEntry[], known: KnownUrls): Promise<CreateImportResult> {
  if (items.length === 0) return { ok: false, error: "There are no valid links to import." };
  if (!items.some((item) => item.kind === "valid")) return { ok: false, error: "Every one of these links is already in your library." };
  if (items.length > serverEnv.IMPORT_MAX_ITEMS) {
    return { ok: false, error: `An import can hold up to ${serverEnv.IMPORT_MAX_ITEMS} links. Remove some and try again.` };
  }
  const rate = await hitRateLimit(`import:create:${userId}`, CREATE_LIMIT_PER_HOUR, 3600);
  if (!rate.allowed) return { ok: false, error: "You've started a lot of imports this hour. Try again later." };
  const id = await db.transaction(async (tx) => {
    await lockImportScheduling(tx);
    const [job] = await tx.insert(schema.importJob).values({ userId, ...source, total: items.length }).returning({ id: schema.importJob.id });
    if (!job) throw new Error("import_job insert returned no row");
    const rows = items.map((item, position) => toItemRow(item, { jobId: job.id, userId, position, known }));
    await tx.insert(schema.importItem).values(rows);
    const skipped = rows.filter((row) => row.status === "skipped_duplicate").length;
    if (skipped > 0) await applyProgress(tx, job.id, { succeeded: 0, failed: 0, skipped });
    await dispatchImportItems(tx);
    return job.id;
  });
  kickWorker();
  return { ok: true, id };
}

function toItemRow(item: ImportableEntry, context: { jobId: string; userId: string; position: number; known: KnownUrls }): typeof schema.importItem.$inferInsert {
  const base = { jobId: context.jobId, userId: context.userId, position: context.position, url: item.url, normalizedUrl: item.normalizedUrl };
  if (item.kind === "valid") return base;
  const summaryId = context.known.get(item.normalizedUrl) ?? null;
  return {
    ...base,
    status: "skipped_duplicate",
    summaryId,
    errorCode: "duplicate",
    errorMessage: summaryId ? DUPLICATE_MESSAGE : IN_PROGRESS_MESSAGE,
  };
}
