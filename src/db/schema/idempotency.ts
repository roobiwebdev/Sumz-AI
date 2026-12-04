import { integer, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { apikey } from "./auth";

export const idempotencyStatus = pgEnum("idempotency_status", ["in_progress", "completed"]);

/**
 * SOURCE OF TRUTH KEYWORDS: idempotency_key, Idempotency-Key header, replay, request hash, stored response, 24h TTL
 * WHAT:  One row per (API key, Idempotency-Key): a hash of the request and, once finished, the response.
 * WHY:   Clients retry POSTs after timeouts. Replaying the stored response means a retry never creates a
 *        second summary or burns a second unit of quota. The unique index makes the claim atomic.
 * WHERE: src/server/api/idempotency.ts.
 */
export const idempotencyKey = pgTable(
  "idempotency_key",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    apiKeyId: text("api_key_id")
      .notNull()
      .references(() => apikey.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    requestHash: text("request_hash").notNull(),
    status: idempotencyStatus("status").notNull().default("in_progress"),
    responseStatus: integer("response_status"),
    responseBody: jsonb("response_body").$type<unknown>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [uniqueIndex("idempotency_key_api_key_key_idx").on(t.apiKeyId, t.key)],
);

export type IdempotencyKeyRow = typeof idempotencyKey.$inferSelect;
