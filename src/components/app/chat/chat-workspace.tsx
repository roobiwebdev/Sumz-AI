"use client";

import { DatabaseZap, Plus } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { titleFrom, type ChatUIMessage } from "@/lib/chat";
import type { LibraryStatus, ThreadItem } from "@/server/chat/threads";
import { ChatView } from "./chat-view";
import { ThreadDrawer } from "./thread-drawer";
import { ThreadColumn } from "./thread-list";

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
 * WHAT:  The chat page: page header, conversation column beside the active conversation (a drawer on phones).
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

  const removeThread = (id: string) => setThreads((current) => current.filter((thread) => thread.id !== id));

  return (
    <div className="space-y-5 lg:space-y-6">
      <PageHeader
        title={
          <>
            Chat with your <span className="text-gradient-brand">library</span>
          </>
        }
        description="Answers come only from articles you saved, with a source for every claim."
        actions={
          <>
            <span className="hidden sm:block">
              <Badge tone={library.indexed < library.summaries ? "brand" : "neutral"} className="h-9 rounded-xl px-3 text-xs">
                <DatabaseZap className="size-3.5" aria-hidden />
                {library.indexed}/{library.summaries} searchable
              </Badge>
            </span>
            <ThreadDrawer threads={threads} activeId={threadId} onDeleted={removeThread} />
            <ButtonLink href="/app/chat" variant="outline" size="sm">
              <Plus className="size-4" aria-hidden />
              New chat
            </ButtonLink>
          </>
        }
      />
      <div className="grid h-[calc(100dvh-17rem)] min-h-[30rem] grid-cols-1 gap-4 sm:h-[calc(100dvh-15rem)] lg:h-[calc(100dvh-14.5rem)] lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-5">
        <ThreadColumn threads={threads} activeId={threadId} onDeleted={removeThread} />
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
    </div>
  );
}
