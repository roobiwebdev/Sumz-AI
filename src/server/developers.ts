import "server-only";
import { and, count, desc, eq, gte, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { auth } from "./auth";

export const USAGE_CHART_DAYS = 14;
export const MAX_API_KEYS_PER_USER = 20;
const DAY_MS = 24 * 60 * 60 * 1000;

export type ApiKeyView = {
  id: string;
  name: string | null;
  start: string | null;
  createdAt: Date;
  lastUsedAt: Date | null;
  expiresAt: Date | null;
};

export type UsageSeries = { keyId: string | null; ok: number[]; error: number[] };
export type ApiUsage = { days: string[]; series: UsageSeries[] };

/**
 * SOURCE OF TRUTH KEYWORDS: listApiKeys, createApiKey, revokeApiKey, API key management, key prefix, last used
 * WHAT:  Lists, creates and revokes a user's API keys. Keys are minted by the Better Auth api-key plugin
 *        (hashed at rest, `sumz_live_` prefix); the full key is only ever returned by create.
 * WHY:   The developer settings page needs metadata only (start, last used), so listing reads the table
 *        directly with an owner filter and never selects the hashed key column.
 * WHERE: src/app/app/developers/actions.ts and page.tsx.
 */
export async function listApiKeys(userId: string): Promise<ApiKeyView[]> {
  return db
    .select({
      id: schema.apikey.id,
      name: schema.apikey.name,
      start: schema.apikey.start,
      createdAt: schema.apikey.createdAt,
      lastUsedAt: schema.apikey.lastRequest,
      expiresAt: schema.apikey.expiresAt,
    })
    .from(schema.apikey)
    .where(eq(schema.apikey.referenceId, userId))
    .orderBy(desc(schema.apikey.createdAt));
}

export async function createApiKey(userId: string, name: string): Promise<{ ok: true; key: string; id: string } | { ok: false; error: string }> {
  const [existing] = await db.select({ value: count() }).from(schema.apikey).where(eq(schema.apikey.referenceId, userId));
  if ((existing?.value ?? 0) >= MAX_API_KEYS_PER_USER) return { ok: false, error: `You can have up to ${MAX_API_KEYS_PER_USER} API keys. Revoke one first.` };
  const created = await auth.api.createApiKey({ body: { name, userId } });
  return { ok: true, key: created.key, id: created.id };
}

export async function revokeApiKey(userId: string, keyId: string): Promise<boolean> {
  const rows = await db
    .delete(schema.apikey)
    .where(and(eq(schema.apikey.id, keyId), eq(schema.apikey.referenceId, userId)))
    .returning({ id: schema.apikey.id });
  return rows.length > 0;
}

/**
 * SOURCE OF TRUTH KEYWORDS: apiUsageByKey, API usage chart, requests per day, per key usage, usage_event api_request
 * WHAT:  Daily API request counts (ok vs error) per key for the last 14 UTC days, zero-filled.
 * WHY:   Read from the usage ledger, the same numbers the admin dashboard sees; revoked keys still show up
 *        so past traffic doesn't vanish from the chart.
 * WHERE: /app/developers usage chart.
 */
export async function apiUsageByKey(userId: string, now = new Date()): Promise<ApiUsage> {
  const days = lastUtcDays(now, USAGE_CHART_DAYS);
  const day = sql<string>`to_char(${schema.usageEvent.at} at time zone 'UTC', 'YYYY-MM-DD')`;
  const rows = await db
    .select({ day, keyId: schema.usageEvent.apiKeyId, status: schema.usageEvent.status, requests: count() })
    .from(schema.usageEvent)
    .where(and(eq(schema.usageEvent.userId, userId), eq(schema.usageEvent.op, "api_request"), gte(schema.usageEvent.at, new Date(`${days[0]}T00:00:00Z`))))
    .groupBy(day, schema.usageEvent.apiKeyId, schema.usageEvent.status);
  const byKey = new Map<string | null, UsageSeries>();
  for (const row of rows) {
    const index = days.indexOf(row.day);
    if (index === -1) continue;
    const series = byKey.get(row.keyId) ?? { keyId: row.keyId, ok: days.map(() => 0), error: days.map(() => 0) };
    const bucket = row.status === "ok" ? series.ok : series.error;
    bucket[index] = (bucket[index] ?? 0) + row.requests;
    byKey.set(row.keyId, series);
  }
  return { days, series: [...byKey.values()] };
}

function lastUtcDays(now: Date, total: number): string[] {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Array.from({ length: total }, (_, i) => new Date(today - (total - 1 - i) * DAY_MS).toISOString().slice(0, 10));
}
