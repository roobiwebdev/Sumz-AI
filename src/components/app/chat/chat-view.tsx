"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { RotateCcw, Sparkles } from "lucide-react";
import { useMemo } from "react";
import { chatDataSchemas, messageText, type ChatUIMessage } from "@/lib/chat";
import type { LibraryStatus } from "@/server/chat/threads";
import { readChatError } from "./chat-error";
import { ChatComposer } from "./chat-composer";
import { ConversationStart, EmptyLibrary } from "./chat-empty";
import { ChatMessage, PendingAnswer } from "./chat-message";
import { useStickToBottom } from "./use-stick-to-bottom";

type ChatViewProps = {
  threadId: string;
  initialMessages: ChatUIMessage[];
  library: LibraryStatus;
  quota: { used: number; limit: number };
  configured: boolean;
  onAnswered: (firstQuestion: string) => void;
};

function chatTransport(threadId: string) {
  return new DefaultChatTransport<ChatUIMessage>({
    api: "/api/chat",
    prepareSendMessagesRequest: ({ messages }) => ({ body: { threadId, message: messages.at(-1) } }),
  });
}

/**
 * SOURCE OF TRUTH KEYWORDS: ChatView, useChat, chat panel, streaming answer, stop, retry, quota, autoscroll
 * WHAT:  One conversation: messages, streaming state, errors and the composer, wired to /api/chat.
 * WHY:   The transport sends only the newest message plus the thread id; the server owns history, so a
 *        tampered client can't rewrite earlier turns.
 * WHERE: src/components/app/chat/chat-workspace.tsx.
 */
export function ChatView({ threadId, initialMessages, library, quota, configured, onAnswered }: ChatViewProps) {
  const transport = useMemo(() => chatTransport(threadId), [threadId]);
  const { messages, sendMessage, status, stop, error, regenerate, clearError } = useChat<ChatUIMessage>({
    id: threadId,
    messages: initialMessages,
    transport,
    dataPartSchemas: chatDataSchemas,
    onFinish: ({ messages: finished, isError }) => {
      const firstQuestion = finished.find((message) => message.role === "user");
      if (!isError && firstQuestion) onAnswered(messageText(firstQuestion));
    },
  });
  const busy = status === "submitted" || status === "streaming";
  const scrollRef = useStickToBottom();
  const remaining = Math.max(0, quota.limit - quota.used);
  const failure = error ? readChatError(error) : null;
  const emptyLibrary = library.summaries === 0;
  const blocked = !configured || emptyLibrary || remaining === 0;

  function ask(text: string) {
    clearError();
    void sendMessage({ text });
  }

  return (
    <section aria-label="Conversation" className="flex h-[calc(100dvh-15rem)] min-h-[30rem] min-w-0 flex-col overflow-hidden rounded-3xl border border-border bg-surface/80 shadow-2xl shadow-black/40 backdrop-blur lg:h-[calc(100dvh-12rem)]">
      <header className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-3 sm:px-5">
        <h1 className="flex min-w-0 items-center gap-2 font-display text-base font-bold">
          <Sparkles className="size-4 shrink-0 text-brand" aria-hidden />
          <span className="truncate">
            Chat with your <span className="text-gradient-brand">library</span>
          </span>
        </h1>
        <span className="shrink-0 text-xs text-subtle">
          {library.indexed}/{library.summaries} <span className="hidden sm:inline">articles</span> searchable
        </span>
      </header>

      <div ref={scrollRef} className="scrollbar-brand min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <div>
          {emptyLibrary ? (
            <EmptyLibrary />
          ) : messages.length === 0 ? (
            <ConversationStart library={library} disabled={blocked} onPick={ask} />
          ) : (
            <ol className="space-y-6">
              {messages.map((message, index) => (
                <ChatMessage key={message.id} message={message} streaming={busy && index === messages.length - 1} />
              ))}
              {status === "submitted" && messages.at(-1)?.role === "user" ? <PendingAnswer /> : null}
            </ol>
          )}
          {failure ? (
            <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
              <span>{failure.message}</span>
              {failure.code !== "quota_exceeded" ? (
                <button type="button" onClick={() => void regenerate()} className="inline-flex items-center gap-1.5 font-medium underline-offset-4 hover:underline">
                  <RotateCcw className="size-3.5" aria-hidden />
                  Try again
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <ChatComposer busy={busy} disabled={blocked} remaining={remaining} limit={quota.limit} configured={configured} onSubmit={ask} onStop={() => void stop()} />
      <p className="sr-only" aria-live="polite">
        {status === "submitted" ? "Searching your library" : status === "ready" && messages.length > 0 ? "Answer ready" : ""}
      </p>
    </section>
  );
}
