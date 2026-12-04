import { bigint, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const usageOp = pgEnum("usage_op", ["summarize", "chat", "embed", "api_request", "webhook_delivery", "import_item"]);
export const usageChannel = pgEnum("usage_channel", ["web", "api", "extension", "import", "system"]);
export const usageStatus = pgEnum("usage_status", ["pending", "ok", "error"]);

/**
 * SOURCE OF TRUTH KEYWORDS: usage_event, usage ledger, telemetry, cost, tokens, latency, quota, observability
 * WHAT:  One row per billable or measurable operation: who, which channel, tokens, cost and stage timings.
 * WHY:   Quotas, per-key API usage, the admin dashboard and spend alerts all read this one ledger, so
 *        deleting a summary never refunds quota and every number on every chart agrees.
 * WHERE: src/server/telemetry.ts writes it; src/server/quota.ts and the admin/developer pages read it.
 */
export const usageEvent = pgTable(
  "usage_event",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
    op: usageOp("op").notNull(),
    channel: usageChannel("channel").notNull(),
    status: usageStatus("status").notNull(),
    errorCode: text("error_code"),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    apiKeyId: text("api_key_id"),
    model: text("model"),
    inputTokens: integer("input_tokens").notNull().default(0),
    cachedTokens: integer("cached_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    reasoningTokens: integer("reasoning_tokens").notNull().default(0),
    costMicros: bigint("cost_micros", { mode: "number" }).notNull().default(0),
    fetchMs: integer("fetch_ms"),
    extractMs: integer("extract_ms"),
    llmMs: integer("llm_ms"),
    totalMs: integer("total_ms"),
    domain: text("domain"),
    meta: jsonb("meta").$type<Record<string, string | number | boolean | null>>(),
  },
  (t) => [
    index("usage_event_at_idx").on(t.at),
    index("usage_event_op_at_idx").on(t.op, t.at),
    index("usage_event_user_at_idx").on(t.userId, t.at),
    index("usage_event_domain_at_idx").on(t.domain, t.at),
    index("usage_event_api_key_at_idx").on(t.apiKeyId, t.at),
  ],
);

export type UsageEventRow = typeof usageEvent.$inferSelect;
export type UsageOp = (typeof usageOp.enumValues)[number];
export type UsageChannel = (typeof usageChannel.enumValues)[number];
