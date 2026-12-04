"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useMemo } from "react";
import { chatDataSchemas, messageText, type ChatUIMessage } from "@/lib/chat";
import type { LibraryStatus } from "@/server/chat/threads";
import { ChatAlert } from "./chat-alert";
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
    <section aria-label="Conversation" className="relative flex h-full min-w-0 flex-col overflow-hidden rounded-3xl card-surface">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-10 h-8 bg-gradient-to-b from-surface to-transparent" />
      <div ref={scrollRef} className="scrollbar-brand min-h-0 flex-1 overflow-y-auto px-4 pt-6 pb-4 sm:px-8 sm:pt-8">
        <div className="mx-auto max-w-3xl">
          {emptyLibrary ? (
            <EmptyLibrary />
          ) : messages.length === 0 ? (
            <ConversationStart library={library} disabled={blocked} onPick={ask} />
          ) : (
            <ol className="space-y-8">
              {messages.map((message, index) => (
                <ChatMessage key={message.id} message={message} streaming={busy && index === messages.length - 1} />
              ))}
              {status === "submitted" && messages.at(-1)?.role === "user" ? <PendingAnswer /> : null}
            </ol>
          )}
          {failure ? (
            <div className="mt-6">
              <ChatAlert failure={failure} onRetry={() => void regenerate()} />
            </div>
          ) : null}
        </div>
      </div>

      <div className="relative px-3 pb-3 sm:px-6 sm:pb-5">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-10 h-10 bg-gradient-to-t from-surface to-transparent" />
        <ChatComposer busy={busy} disabled={blocked} remaining={remaining} limit={quota.limit} configured={configured} onSubmit={ask} onStop={() => void stop()} />
      </div>
      <p className="sr-only" aria-live="polite">
        {status === "submitted" ? "Searching your library" : status === "ready" && messages.length > 0 ? "Answer ready" : ""}
      </p>
    </section>
  );
}
