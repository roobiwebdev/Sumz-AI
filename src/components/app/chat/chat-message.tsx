"use client";

import { Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { citedNumbers, messageCitations, messageText, type ChatUIMessage, type Citation } from "@/lib/chat";
import { AnswerText } from "./answer-text";
import { SourceCard, SourceStrip } from "./sources";

const ENTER = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] } } as const;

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
    <motion.li {...ENTER} className="flex justify-end pl-10 sm:pl-24">
      <p className="rounded-3xl rounded-br-lg border border-border bg-surface-raised px-4 py-2.5 text-[0.95rem] leading-relaxed whitespace-pre-wrap text-foreground">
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
    <motion.li {...ENTER} className="flex gap-3 sm:gap-4">
      <AssistantAvatar />
      <div className="min-w-0 flex-1 space-y-4">
        <AssistantLabel />
        {text ? (
          <AnswerText text={text} citations={citations} openSource={openSource} onCite={toggle} streaming={streaming} />
        ) : (
          <SearchingNote citations={citations} />
        )}
        <AnimatePresence initial={false}>{open ? <SourceCard key={open.n} citation={open} onClose={() => setOpenSource(null)} /> : null}</AnimatePresence>
        {!streaming && usedSources.length > 0 ? <SourceStrip sources={usedSources} openSource={openSource} onToggle={toggle} /> : null}
      </div>
    </motion.li>
  );
}

function AssistantAvatar() {
  return (
    <span aria-hidden className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-on-brand shadow-ember">
      <Sparkles className="size-4" />
    </span>
  );
}

function AssistantLabel() {
  return <p className="pt-1.5 font-mono text-[11px] leading-5 tracking-wider text-subtle uppercase">Sumz · from your library</p>;
}

function SearchingNote({ citations }: { citations: Citation[] }) {
  const articles = new Set(citations.map((citation) => citation.summaryId)).size;
  return (
    <TypingLine>
      {citations.length > 0 ? `Found ${citations.length} passages in ${articles} ${articles === 1 ? "article" : "articles"}. Writing…` : "Thinking…"}
    </TypingLine>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: PendingAnswer, typing indicator, searching library, waiting for answer
 * WHAT:  The assistant row shown between sending a question and the first streamed part.
 * WHERE: src/components/app/chat/chat-view.tsx.
 */
export function PendingAnswer() {
  return (
    <motion.li {...ENTER} className="flex gap-3 sm:gap-4">
      <AssistantAvatar />
      <div className="min-w-0 flex-1 space-y-4">
        <AssistantLabel />
        <TypingLine>Searching your library…</TypingLine>
      </div>
    </motion.li>
  );
}

function TypingLine({ children }: { children: React.ReactNode }) {
  return (
    <p className="inline-flex items-center gap-2.5 rounded-full border border-border bg-surface-raised/60 px-3.5 py-1.5 text-sm text-muted">
      <TypingDots />
      {children}
    </p>
  );
}

function TypingDots() {
  return (
    <span aria-hidden className="inline-flex gap-1">
      {[0, 1, 2].map((dot) => (
        <motion.span
          key={dot}
          className="size-1.5 rounded-full bg-brand"
          animate={{ opacity: [0.25, 1, 0.25], y: [0, -2, 0] }}
          transition={{ duration: 1.1, repeat: Infinity, delay: dot * 0.18 }}
        />
      ))}
    </span>
  );
}
