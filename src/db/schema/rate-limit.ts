import { integer, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

/**
 * SOURCE OF TRUTH KEYWORDS: rate_limit_bucket, rate limiter, fixed window, throttling, 429
 * WHAT:  A counter per key per fixed time window.
 * WHY:   Serverless instances share no memory, so the count lives in Postgres and is bumped with one
 *        atomic upsert. No Redis to run.
 * WHERE: src/server/rate-limit.ts.
 */
export const rateLimitBucket = pgTable(
  "rate_limit_bucket",
  {
    key: text("key").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.key, t.windowStart] })],
);
