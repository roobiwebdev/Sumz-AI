"use client";

import { ArrowUpRight, BookOpen, Library, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { LibraryStatus } from "@/server/chat/threads";

const GENERAL_QUESTIONS = ["What themes connect the articles I've saved?", "Which saved article should I read in full first, and why?"];
const MAX_STARTERS = 4;

/**
 * SOURCE OF TRUTH KEYWORDS: EmptyLibrary, no summaries, chat empty state, summarize first
 * WHAT:  Shown instead of the conversation when the user has no summaries to chat with.
 * WHY:   Chat answers only from the library, so the one useful next step is to save an article.
 * WHERE: src/components/app/chat/chat-view.tsx.
 */
export function EmptyLibrary() {
  return (
    <div className="mx-auto max-w-xl py-6">
      <EmptyState
        icon={Library}
        title="Your library is empty"
        description="Chat answers from the articles you've summarized, with a citation for every claim. Summarize a few articles and come back."
        action={
          <ButtonLink href="/app">
            <BookOpen className="size-4" aria-hidden />
            Summarize your first article
          </ButtonLink>
        }
      />
    </div>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: ConversationStart, starter questions, suggested prompts, new chat hero, indexing note
 * WHAT:  The opening screen of a new conversation: what chat can do, an indexing note while summaries
 *        are still being embedded, and starter questions built from the user's recent article titles.
 * WHY:   A blank box gives no hint of what works; questions about articles the user actually saved do.
 * WHERE: src/components/app/chat/chat-view.tsx.
 */
export function ConversationStart({ library, disabled, onPick }: { library: LibraryStatus; disabled: boolean; onPick: (question: string) => void }) {
  const pendingIndex = library.summaries - library.indexed;
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center py-4 text-center sm:py-8">
      <motion.span
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="inline-flex size-14 items-center justify-center rounded-2xl bg-brand-gradient text-on-brand shadow-ember"
      >
        <Sparkles className="size-6" aria-hidden />
      </motion.span>
      <h2 className="mt-6 font-display text-2xl font-bold tracking-tight text-balance sm:text-3xl">
        Ask your <span className="text-gradient-brand">library</span> anything
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
        Answers come only from the {library.summaries} {library.summaries === 1 ? "article" : "articles"} you&apos;ve saved, and every claim links back to its source.
      </p>
      {pendingIndex > 0 ? (
        <p role="status" className="mt-4 inline-flex items-center gap-2 rounded-full border border-border bg-surface-raised px-3 py-1 text-xs text-muted">
          <span className="size-1.5 animate-pulse rounded-full bg-brand" aria-hidden />
          {pendingIndex} {pendingIndex === 1 ? "article is" : "articles are"} still being indexed
        </p>
      ) : null}
      <p className="mt-8 font-mono text-[11px] tracking-wider text-subtle uppercase">Try asking</p>
      <ul className="mt-3 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
        {starterQuestions(library.recentTitles).map((question, index) => (
          <motion.li key={question} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 * index, duration: 0.25 }} className="min-w-0">
            <StarterChip question={question} disabled={disabled} onPick={onPick} />
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

function StarterChip({ question, disabled, onPick }: { question: string; disabled: boolean; onPick: (question: string) => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onPick(question)}
      className="group flex h-full w-full items-start justify-between gap-3 rounded-2xl border border-border bg-surface-raised/50 px-4 py-3.5 text-left text-sm leading-snug text-foreground transition-colors hover:border-brand/50 hover:bg-brand/5 disabled:pointer-events-none disabled:opacity-50"
    >
      <span className="min-w-0 break-words">{question}</span>
      <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-subtle transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden />
    </button>
  );
}

function starterQuestions(recentTitles: string[]): string[] {
  const fromTitles = recentTitles.slice(0, 2).map((title) => `What are the key takeaways from "${title}"?`);
  return [...fromTitles, ...GENERAL_QUESTIONS].slice(0, MAX_STARTERS);
}
