"use client";

import { Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { citedNumbers, messageCitations, messageText, type ChatUIMessage, type Citation } from "@/lib/chat";
import { AnswerText } from "./answer-text";
import { SourceCard, SourceList } from "./sources";

/**
 * SOURCE OF TRUTH KEYWORDS: ChatMessage, user bubble, assistant answer, citations, source card, PendingAnswer
 * WHAT:  Renders one chat message: the user's question as a bubble, or the assistant's answer as plain
 *        text with citation chips, the cited sources, and a detail card for the chip that is open.
 * WHY:   Answers never render as HTML or markdown, so neither the model nor a poisoned article can inject
 *        markup; chips only link to sources the server actually retrieved.
 * WHERE: src/components/app/chat/chat-view.tsx.
 */
export function ChatMessage({ message, streaming }: { message: ChatUIMessage; streaming: boolean }) {
  if (message.role === "user") return <UserMessage text={messageText(message)} />;
  return <AssistantMessage message={message} streaming={streaming} />;
}

function UserMessage({ text }: { text: string }) {
  return (
    <motion.li initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex justify-end">
      <p className="max-w-[85%] rounded-2xl rounded-br-md bg-surface-raised px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-foreground ring-1 ring-border">
        {text}
      </p>
    </motion.li>
  );
}

function AssistantMessage({ message, streaming }: { message: ChatUIMessage; streaming: boolean }) {
  const [openSource, setOpenSource] = useState<number | null>(null);
  const text = messageText(message);
  const citations = messageCitations(message);
  const cited = citedNumbers(text);
  const usedSources = citations.filter((citation) => cited.has(citation.n));
  const open = citations.find((citation) => citation.n === openSource) ?? null;
  const toggle = (n: number) => setOpenSource((current) => (current === n ? null : n));

  return (
    <motion.li initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3">
      <AssistantAvatar />
      <div className="min-w-0 flex-1 space-y-3">
        {text ? (
          <AnswerText text={text} citations={citations} openSource={openSource} onCite={toggle} streaming={streaming} />
        ) : (
          <SearchingNote citations={citations} />
        )}
        <AnimatePresence initial={false}>{open ? <SourceCard key={open.n} citation={open} onClose={() => setOpenSource(null)} /> : null}</AnimatePresence>
        {!streaming && usedSources.length > 0 ? <SourceList sources={usedSources} openSource={openSource} onToggle={toggle} /> : null}
      </div>
    </motion.li>
  );
}

function AssistantAvatar() {
  return (
    <span aria-hidden className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-background shadow-lg shadow-brand-strong/20">
      <Sparkles className="size-4" />
    </span>
  );
}

function SearchingNote({ citations }: { citations: Citation[] }) {
  const articles = new Set(citations.map((citation) => citation.summaryId)).size;
  return (
    <p className="flex items-center gap-2 pt-1.5 text-sm text-muted">
      <TypingDots />
      {citations.length > 0 ? `Found ${citations.length} passages in ${articles} ${articles === 1 ? "article" : "articles"}. Writing…` : "Thinking…"}
    </p>
  );
}

export function PendingAnswer() {
  return (
    <motion.li initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3">
      <AssistantAvatar />
      <p className="flex items-center gap-2 pt-1.5 text-sm text-muted">
        <TypingDots />
        Searching your library…
      </p>
    </motion.li>
  );
}

function TypingDots() {
  return (
    <span aria-hidden className="inline-flex gap-1">
      {[0, 1, 2].map((dot) => (
        <motion.span
          key={dot}
          className="size-1.5 rounded-full bg-brand"
          animate={{ opacity: [0.25, 1, 0.25] }}
          transition={{ duration: 1.1, repeat: Infinity, delay: dot * 0.18 }}
        />
      ))}
    </span>
  );
}
