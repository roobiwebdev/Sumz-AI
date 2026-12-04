"use client";

import { useState } from "react";
import { titleFrom, type ChatUIMessage } from "@/lib/chat";
import type { LibraryStatus, ThreadItem } from "@/server/chat/threads";
import { ChatView } from "./chat-view";
import { ThreadList } from "./thread-list";

type ChatWorkspaceProps = {
  threads: ThreadItem[];
  library: LibraryStatus;
  usage: { used: number; limit: number };
  configured: boolean;
  threadId: string;
  initialMessages: ChatUIMessage[];
  isNew: boolean;
};

/**
 * SOURCE OF TRUTH KEYWORDS: ChatWorkspace, chat page layout, thread sidebar, chat view, new thread
 * WHAT:  The chat page: conversation list beside (or above, on phones) the active conversation.
 * WHY:   Owns the thread list state so a brand-new thread appears in the list the moment its first
 *        answer finishes, without reloading the page and interrupting the conversation.
 * WHERE: src/app/app/chat/page.tsx, src/app/app/chat/[id]/page.tsx.
 */
export function ChatWorkspace({ threads: initialThreads, library, usage, configured, threadId, initialMessages, isNew }: ChatWorkspaceProps) {
  const [threads, setThreads] = useState(initialThreads);
  const [used, setUsed] = useState(usage.used);

  function handleAnswered(firstQuestion: string) {
    setUsed((count) => count + 1);
    setThreads((current) => {
      const existing = current.find((thread) => thread.id === threadId);
      const updated = { id: threadId, title: existing?.title ?? titleFrom(firstQuestion), updatedAt: new Date() };
      return [updated, ...current.filter((thread) => thread.id !== threadId)];
    });
    if (isNew) window.history.replaceState(null, "", `/app/chat/${threadId}`);
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <ThreadList threads={threads} activeId={threadId} onDeleted={(id) => setThreads((current) => current.filter((thread) => thread.id !== id))} />
      <ChatView
        key={threadId}
        threadId={threadId}
        initialMessages={initialMessages}
        library={library}
        quota={{ used, limit: usage.limit }}
        configured={configured}
        onAnswered={handleAnswered}
      />
    </div>
  );
}
