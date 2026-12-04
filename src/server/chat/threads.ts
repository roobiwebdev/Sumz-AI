import "server-only";
import { safeValidateUIMessages } from "ai";
import { and, asc, count, desc, eq, isNotNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { chatDataSchemas, titleFrom, type ChatUIMessage } from "@/lib/chat";

const THREAD_LIST_LIMIT = 50;

export type ThreadItem = { id: string; title: string; updatedAt: Date };

/**
 * SOURCE OF TRUTH KEYWORDS: chat threads service, listThreads, loadThreadMessages, claimThread, saveChatMessage, deleteThread
 * WHAT:  Reads and writes chat threads and their messages, always scoped to the owning user.
 * WHY:   Thread ids come from the client (useChat creates them), so every read and write checks ownership
 *        here; messages read back from jsonb are re-validated before they reach the model or the UI.
 * WHERE: src/app/api/chat/route.ts, src/app/app/chat/*.
 */
export async function listThreads(userId: string): Promise<ThreadItem[]> {
  return db
    .select({ id: schema.chatThread.id, title: schema.chatThread.title, updatedAt: schema.chatThread.updatedAt })
    .from(schema.chatThread)
    .where(eq(schema.chatThread.userId, userId))
    .orderBy(desc(schema.chatThread.updatedAt))
    .limit(THREAD_LIST_LIMIT);
}

export async function loadThreadMessages(userId: string, threadId: string): Promise<ChatUIMessage[] | null> {
  const [thread] = await db
    .select({ id: schema.chatThread.id })
    .from(schema.chatThread)
    .where(and(eq(schema.chatThread.id, threadId), eq(schema.chatThread.userId, userId)));
  if (!thread) return null;
  const rows = await db
    .select({ id: schema.chatMessage.id, role: schema.chatMessage.role, parts: schema.chatMessage.parts })
    .from(schema.chatMessage)
    .where(eq(schema.chatMessage.threadId, threadId))
    .orderBy(asc(schema.chatMessage.createdAt));
  return validStoredMessages(rows);
}

async function validStoredMessages(rows: { id: string; role: "user" | "assistant"; parts: unknown }[]): Promise<ChatUIMessage[]> {
  const checked = await Promise.all(rows.map((row) => safeValidateUIMessages<ChatUIMessage>({ messages: [row], dataSchemas: chatDataSchemas })));
  return checked.flatMap((result) => (result.success ? result.data : []));
}

export type ClaimResult = "created" | "owned" | "forbidden";

export async function claimThread(userId: string, threadId: string, firstQuestion: string): Promise<ClaimResult> {
  const inserted = await db
    .insert(schema.chatThread)
    .values({ id: threadId, userId, title: titleFrom(firstQuestion) })
    .onConflictDoNothing({ target: schema.chatThread.id })
    .returning({ id: schema.chatThread.id });
  if (inserted.length > 0) return "created";
  const [owned] = await db
    .select({ id: schema.chatThread.id })
    .from(schema.chatThread)
    .where(and(eq(schema.chatThread.id, threadId), eq(schema.chatThread.userId, userId)));
  return owned ? "owned" : "forbidden";
}

export async function saveChatMessage(threadId: string, message: ChatUIMessage): Promise<void> {
  const role = message.role;
  if (role === "system") return;
  await db.transaction(async (tx) => {
    await tx.insert(schema.chatMessage).values({ id: message.id, threadId, role, parts: message.parts }).onConflictDoNothing();
    await tx.update(schema.chatThread).set({ updatedAt: new Date() }).where(eq(schema.chatThread.id, threadId));
  });
}

export async function deleteThread(userId: string, threadId: string): Promise<boolean> {
  const rows = await db
    .delete(schema.chatThread)
    .where(and(eq(schema.chatThread.id, threadId), eq(schema.chatThread.userId, userId)))
    .returning({ id: schema.chatThread.id });
  return rows.length > 0;
}

export type LibraryStatus = { summaries: number; indexed: number; recentTitles: string[] };

/**
 * SOURCE OF TRUTH KEYWORDS: libraryStatus, indexed summaries, starter questions, empty library, chat empty state
 * WHAT:  How many summaries the user has, how many are searchable yet, and a few recent titles.
 * WHY:   The chat page shows an empty state, an "indexing" note and starter questions from these numbers.
 * WHERE: src/app/app/chat/page.tsx and [id]/page.tsx.
 */
export async function libraryStatus(userId: string): Promise<LibraryStatus> {
  const owned = eq(schema.summary.userId, userId);
  const [totals, indexed, recent] = await Promise.all([
    db.select({ value: count() }).from(schema.summary).where(owned),
    db.select({ value: count() }).from(schema.summary).where(and(owned, isNotNull(schema.summary.indexedAt))),
    db
      .select({ title: schema.summary.title })
      .from(schema.summary)
      .where(and(owned, isNotNull(schema.summary.title)))
      .orderBy(desc(schema.summary.createdAt))
      .limit(3),
  ]);
  return {
    summaries: totals[0]?.value ?? 0,
    indexed: indexed[0]?.value ?? 0,
    recentTitles: recent.flatMap((row) => (row.title ? [row.title] : [])),
  };
}
