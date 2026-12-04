import { sql } from "drizzle-orm";
import { boolean, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

/**
 * SOURCE OF TRUTH KEYWORDS: webhook_endpoint, webhook endpoints, signing secret, secret rotation, subscribed events, auto-disable
 * WHAT:  A user's webhook endpoint: URL, subscribed event types, the encrypted signing secret (plus the
 *        previous one during a 24h rotation overlap) and its consecutive-failure counter.
 * WHY:   Secrets are stored encrypted (AES-256-GCM) because they must be readable to sign payloads; the
 *        failure counter lets a dead endpoint switch itself off instead of retrying forever.
 * WHERE: src/server/webhooks/*, the /app/developers page.
 */
export const webhookEndpoint = pgTable(
  "webhook_endpoint",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    description: text("description"),
    events: text("events").array().notNull(),
    secret: text("secret").notNull(),
    previousSecret: text("previous_secret"),
    previousExpiresAt: timestamp("previous_expires_at", { withTimezone: true }),
    enabled: boolean("enabled").notNull().default(true),
    failureCount: integer("failure_count").notNull().default(0),
    disabledReason: text("disabled_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("webhook_endpoint_user_idx").on(t.userId, t.createdAt)],
);

export const webhookDeliveryStatus = pgEnum("webhook_delivery_status", ["pending", "retrying", "succeeded", "failed"]);

/**
 * SOURCE OF TRUTH KEYWORDS: webhook_delivery, delivery log, attempts, response status, next attempt, resend, payload
 * WHAT:  One event sent to one endpoint: the exact JSON payload, attempt count and the last response.
 * WHY:   The delivery log in /app/developers reads this table, and "resend" replays the stored payload, so
 *        receivers always see the same event id and body. One row per (endpoint, event) keeps fan-out
 *        idempotent if the dispatch job runs twice.
 * WHERE: src/server/webhooks/*.
 */
export const webhookDelivery = pgTable(
  "webhook_delivery",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    endpointId: uuid("endpoint_id")
      .notNull()
      .references(() => webhookEndpoint.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    eventId: text("event_id").notNull(),
    eventType: text("event_type").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    status: webhookDeliveryStatus("status").notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    responseStatus: integer("response_status"),
    responseBody: text("response_body"),
    lastError: text("last_error"),
    durationMs: integer("duration_ms"),
    nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    uniqueIndex("webhook_delivery_endpoint_event_idx").on(t.endpointId, t.eventId),
    index("webhook_delivery_user_created_idx").on(t.userId, t.createdAt),
    index("webhook_delivery_pending_idx").on(t.nextAttemptAt).where(sql`${t.status} in ('pending', 'retrying')`),
  ],
);

export type WebhookEndpointRow = typeof webhookEndpoint.$inferSelect;
export type WebhookDeliveryRow = typeof webhookDelivery.$inferSelect;
export type WebhookDeliveryStatus = (typeof webhookDeliveryStatus.enumValues)[number];
