import { index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { usageChannel } from "./usage-event";
import { user } from "./auth";

/**
 * SOURCE OF TRUTH KEYWORDS: summary, summaries, history, saved articles, article url, SummaryRow, share slug, article text
 * WHAT:  One saved article summary, owned by a user.
 * WHY:   History lives in Postgres so it follows the user across devices. The article text is kept
 *        (capped) so chat can search it; share columns live here because a share is a view of one row.
 * WHERE: src/server/summaries.ts.
 */
export const summary = pgTable(
  "summary",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    title: text("title"),
    content: text("content").notNull(),
    articleText: text("article_text"),
    source: usageChannel("source").notNull().default("web"),
    indexedAt: timestamp("indexed_at", { withTimezone: true }),
    shareSlug: text("share_slug"),
    sharedAt: timestamp("shared_at", { withTimezone: true }),
    viewCount: integer("view_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("summary_user_created_idx").on(t.userId, t.createdAt, t.id),
    index("summary_user_url_idx").on(t.userId, t.url),
    uniqueIndex("summary_share_slug_idx").on(t.shareSlug),
  ],
);

export type SummaryRow = typeof summary.$inferSelect;
