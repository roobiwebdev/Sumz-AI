import "server-only";
import { sql } from "drizzle-orm";
import { db, schema } from "@/db";

/**
 * SOURCE OF TRUTH KEYWORDS: rateLimit, hitRateLimit, throttle, fixed window, X-RateLimit, 429, retry after
 * WHAT:  Counts one hit against a key in the current fixed window and says whether it is allowed.
 * WHY:   One atomic upsert in Postgres works across serverless instances without Redis. The result carries
 *        everything the API needs for X-RateLimit-* and Retry-After headers.
 * WHERE: Public API (per key), chat and import endpoints (per user), beacons (per IP).
 */
export type RateLimitResult = { allowed: boolean; limit: number; remaining: number; resetAt: Date };

export async function hitRateLimit(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
  const windowMs = windowSeconds * 1000;
  const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs);
  const [row] = await db
    .insert(schema.rateLimitBucket)
    .values({ key, windowStart, count: 1 })
    .onConflictDoUpdate({
      target: [schema.rateLimitBucket.key, schema.rateLimitBucket.windowStart],
      set: { count: sql`${schema.rateLimitBucket.count} + 1` },
    })
    .returning({ count: schema.rateLimitBucket.count });
  const used = row?.count ?? limit + 1;
  return {
    allowed: used <= limit,
    limit,
    remaining: Math.max(0, limit - used),
    resetAt: new Date(windowStart.getTime() + windowMs),
  };
}

export async function pruneRateLimitBuckets(olderThan: Date): Promise<void> {
  await db.delete(schema.rateLimitBucket).where(sql`${schema.rateLimitBucket.windowStart} < ${olderThan}`);
}
