import { sql } from "drizzle-orm";
import { customType, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid, vector } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { summary } from "./summary";

export const EMBEDDING_DIMENSIONS = 1536;

const tsvector = customType<{ data: string }>({
  dataType: () => "tsvector",
});

export const chunkKind = pgEnum("chunk_kind", ["summary", "article"]);
export const chatRole = pgEnum("chat_role", ["user", "assistant"]);

/**
 * SOURCE OF TRUTH KEYWORDS: summary_chunk, chunks, embeddings, pgvector, tsvector, hybrid search index, RAG corpus
 * WHAT:  One searchable slice of a saved summary or its article text, with its embedding and a
 *        generated full-text vector.
 * WHY:   Chat retrieves passages, not whole articles. Keeping user_id on the chunk lets both the vector
 *        and the full-text search filter by owner without a join. The pgvector extension must exist
 *        before this table (see .artifacts/chat/extra.sql).
 * WHERE: src/server/chat/indexing.ts writes it; src/server/chat/search.ts reads it.
 */
export const summaryChunk = pgTable(
  "summary_chunk",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    summaryId: uuid("summary_id")
      .notNull()
      .references(() => summary.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ord: integer("ord").notNull(),
    kind: chunkKind("kind").notNull(),
    text: text("text").notNull(),
    embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }).notNull(),
    tsv: tsvector("tsv").generatedAlwaysAs(sql`to_tsvector('english', text)`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("summary_chunk_summary_ord_idx").on(t.summaryId, t.ord),
    index("summary_chunk_user_idx").on(t.userId),
    index("summary_chunk_embedding_idx").using("hnsw", t.embedding.op("vector_cosine_ops")),
    index("summary_chunk_tsv_idx").using("gin", t.tsv),
  ],
);

/**
 * SOURCE OF TRUTH KEYWORDS: chat_thread, chat threads, conversations, thread title, ChatThreadRow
 * WHAT:  One conversation with the user's library.
 * WHY:   Threads group messages so history can be reloaded and deleted as a unit.
 * WHERE: src/server/chat/threads.ts.
 */
export const chatThread = pgTable(
  "chat_thread",
  {
    id: uuid("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("chat_thread_user_updated_idx").on(t.userId, t.updatedAt)],
);

/**
 * SOURCE OF TRUTH KEYWORDS: chat_message, message parts, UIMessage storage, citations part, chat history
 * WHAT:  One user or assistant message in AI SDK UIMessage shape (parts as JSON).
 * WHY:   Storing UI parts (text + data-citations) lets a reloaded thread render exactly what streamed.
 *        Parts are re-validated on read because jsonb is untyped.
 * WHERE: src/server/chat/threads.ts.
 */
export const chatMessage = pgTable(
  "chat_message",
  {
    id: text("id").primaryKey(),
    threadId: uuid("thread_id")
      .notNull()
      .references(() => chatThread.id, { onDelete: "cascade" }),
    role: chatRole("role").notNull(),
    parts: jsonb("parts").$type<unknown>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("chat_message_thread_created_idx").on(t.threadId, t.createdAt)],
);

export type ChatThreadRow = typeof chatThread.$inferSelect;
