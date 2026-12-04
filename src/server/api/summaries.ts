import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { splitSummary } from "@/lib/summary-sections";
import type { SummarizeFailureCode, SummaryItem } from "../summaries";
import { ApiError, apiErrors } from "./errors";
import type { SummaryListObject, SummaryObject } from "./schemas";

const AI_RETRY_AFTER_SECONDS = 30;

/**
 * SOURCE OF TRUTH KEYWORDS: toSummaryObject, API summary serializer, sections, created_at, object summary
 * WHAT:  Turns a stored summary into the public `summary` object with labelled `sections`.
 * WHY:   One serializer for create, get, list and replays, so every endpoint returns the same shape.
 * WHERE: src/app/api/v1/summaries/*.
 */
export function toSummaryObject(summary: SummaryItem): SummaryObject {
  return {
    object: "summary",
    id: summary.id,
    url: summary.url,
    title: summary.title,
    content: summary.content,
    sections: splitSummary(summary.content),
    source: summary.source,
    created_at: summary.createdAt.toISOString(),
  };
}

const pageColumns = {
  id: schema.summary.id,
  url: schema.summary.url,
  title: schema.summary.title,
  content: schema.summary.content,
  source: schema.summary.source,
  shareSlug: schema.summary.shareSlug,
  createdAt: schema.summary.createdAt,
  cursorAt: sql<string>`${schema.summary.createdAt}::text`,
};

/**
 * SOURCE OF TRUTH KEYWORDS: listSummaryPage, cursor pagination, keyset pagination, next_cursor, has_more
 * WHAT:  One page of a user's summaries, newest first, using a (created_at, id) keyset cursor.
 * WHY:   Keyset pages stay fast and stable while new summaries arrive, unlike offsets. The cursor keeps
 *        Postgres' microsecond timestamp as text so rows created in the same millisecond are never skipped.
 * WHERE: GET /api/v1/summaries.
 */
export async function listSummaryPage(userId: string, page: { limit: number; cursor?: string }): Promise<SummaryListObject> {
  const after = page.cursor ? decodeCursor(page.cursor) : null;
  const rows = await db
    .select(pageColumns)
    .from(schema.summary)
    .where(
      and(
        eq(schema.summary.userId, userId),
        after ? sql`(${schema.summary.createdAt}, ${schema.summary.id}) < (${after.at}::timestamptz, ${after.id}::uuid)` : undefined,
      ),
    )
    .orderBy(desc(schema.summary.createdAt), desc(schema.summary.id))
    .limit(page.limit + 1);
  const visible = rows.slice(0, page.limit);
  const last = visible.at(-1);
  const hasMore = rows.length > page.limit;
  return {
    object: "list",
    data: visible.map(toSummaryObject),
    has_more: hasMore,
    next_cursor: hasMore && last ? encodeCursor({ at: last.cursorAt, id: last.id }) : null,
  };
}

const cursorShape = z.tuple([z.string().min(1).max(64), z.uuid()]);

function encodeCursor(cursor: { at: string; id: string }): string {
  return Buffer.from(JSON.stringify([cursor.at, cursor.id])).toString("base64url");
}

function decodeCursor(raw: string): { at: string; id: string } {
  const parsed = cursorShape.safeParse(parseJson(Buffer.from(raw, "base64url").toString("utf8")));
  if (!parsed.success || Number.isNaN(Date.parse(parsed.data[0]))) throw apiErrors.validation("The cursor is invalid or expired.", "cursor");
  return { at: parsed.data[0], id: parsed.data[1] };
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * SOURCE OF TRUTH KEYWORDS: summarizeFailureToApiError, failure code mapping, HTTP status, quota_exceeded 429, ai 503
 * WHAT:  Maps a summarizeArticle failure code to the public API status, error type and code.
 * WHY:   Documented once: quota is 429 + Retry-After until midnight UTC (back off and retry tomorrow, no
 *        payment fixes it, so not 402); bad or unreadable links are 422 (retrying the same URL won't help);
 *        AI outages are 503 + Retry-After (safe to retry).
 * WHERE: POST /api/v1/summaries, the API docs error table.
 */
export function summarizeFailureToApiError(code: SummarizeFailureCode, message: string): ApiError {
  switch (code) {
    case "quota_exceeded":
      return new ApiError(429, "rate_limit_error", code, message, { retryAfterSeconds: secondsUntilUtcMidnight() });
    case "unsafe_url":
    case "not_html":
    case "no_text":
    case "fetch_failed":
    case "empty_summary":
      return new ApiError(422, "invalid_request_error", code, message, { param: "url" });
    case "ai_busy":
    case "ai_unavailable":
    case "not_configured":
      return new ApiError(503, "api_error", code, message, { retryAfterSeconds: AI_RETRY_AFTER_SECONDS });
  }
}

export function nextUtcMidnight(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
}

function secondsUntilUtcMidnight(): number {
  return Math.max(1, Math.ceil((nextUtcMidnight().getTime() - Date.now()) / 1000));
}
