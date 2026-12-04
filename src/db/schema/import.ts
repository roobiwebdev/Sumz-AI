import { sql } from "drizzle-orm";
import { index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { summary } from "./summary";

export const importSourceKind = pgEnum("import_source_kind", ["urls", "feed"]);
export const importJobStatus = pgEnum("import_job_status", ["queued", "running", "completed", "canceled"]);
export const importItemStatus = pgEnum("import_item_status", [
  "queued",
  "running",
  "succeeded",
  "failed",
  "skipped_duplicate",
  "over_quota",
  "canceled",
]);

/**
 * SOURCE OF TRUTH KEYWORDS: import_job, bulk import, import batch, import counters, feed import, ImportJobRow
 * WHAT:  One bulk import: where the links came from (pasted list or RSS/Atom feed), its status and counters.
 * WHY:   The counters are updated in the same transaction as each item's final status, so the progress bar
 *        and the `import.completed` event never disagree with the items.
 * WHERE: src/server/imports/*.
 */
export const importJob = pgTable(
  "import_job",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    sourceKind: importSourceKind("source_kind").notNull(),
    sourceLabel: text("source_label").notNull(),
    feedUrl: text("feed_url"),
    status: importJobStatus("status").notNull().default("queued"),
    total: integer("total").notNull().default(0),
    succeeded: integer("succeeded").notNull().default(0),
    failed: integer("failed").notNull().default(0),
    skipped: integer("skipped").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [index("import_job_user_created_idx").on(t.userId, t.createdAt)],
);

/**
 * SOURCE OF TRUTH KEYWORDS: import_item, import queue item, normalized url, dedupe, skipped_duplicate, over_quota, ImportItemRow
 * WHAT:  One link inside a bulk import, its position, status and (when it worked) the summary it produced.
 * WHY:   The unique (job, normalized url) index makes dedupe within a batch a database guarantee. "running"
 *        means a worker slot is held, so counting running rows enforces the per-user and global limits.
 * WHERE: src/server/imports/*.
 */
export const importItem = pgTable(
  "import_item",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => importJob.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    normalizedUrl: text("normalized_url").notNull(),
    position: integer("position").notNull(),
    status: importItemStatus("status").notNull().default("queued"),
    attempts: integer("attempts").notNull().default(0),
    summaryId: uuid("summary_id").references(() => summary.id, { onDelete: "set null" }),
    errorCode: text("error_code"),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("import_item_job_url_idx").on(t.jobId, t.normalizedUrl),
    index("import_item_job_position_idx").on(t.jobId, t.position),
    index("import_item_active_idx").on(t.status, t.userId).where(sql`${t.status} in ('queued', 'running')`),
  ],
);

export type ImportJobRow = typeof importJob.$inferSelect;
export type ImportItemRow = typeof importItem.$inferSelect;
export type ImportJobStatus = (typeof importJobStatus.enumValues)[number];
export type ImportItemStatus = (typeof importItemStatus.enumValues)[number];
