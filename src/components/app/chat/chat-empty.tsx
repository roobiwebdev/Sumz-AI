"use client";

import { ArrowRight, BookOpen, Library, MessageCircleQuestion } from "lucide-react";
import { motion } from "motion/react";
import { ButtonLink } from "@/components/ui/button";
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
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-auto flex max-w-sm flex-col items-center py-10 text-center">
      <span className="inline-flex size-14 items-center justify-center rounded-2xl border border-border bg-surface-raised">
        <Library className="size-6 text-brand" aria-hidden />
      </span>
      <h2 className="mt-5 font-display text-xl font-bold">Your library is empty</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Chat answers from the articles you&apos;ve summarized, with a citation for every claim. Summarize a few articles and come back.
      </p>
      <ButtonLink href="/app" className="mt-6">
        <BookOpen className="size-4" aria-hidden />
        Summarize your first article
      </ButtonLink>
    </motion.div>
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
    <div className="mx-auto flex max-w-xl flex-col items-center py-6 text-center">
      <motion.span
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="inline-flex size-14 items-center justify-center rounded-2xl bg-brand-gradient text-background shadow-xl shadow-brand-strong/25"
      >
        <MessageCircleQuestion className="size-6" aria-hidden />
      </motion.span>
      <h2 className="mt-5 font-display text-2xl font-bold tracking-tight">
        Ask your <span className="text-gradient-brand">library</span> anything
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Answers come only from the {library.summaries} {library.summaries === 1 ? "article" : "articles"} you&apos;ve saved, and every claim links back to its source.
      </p>
      {pendingIndex > 0 ? (
        <p role="status" className="mt-3 rounded-full border border-border bg-surface-raised px-3 py-1 text-xs text-subtle">
          {pendingIndex} {pendingIndex === 1 ? "article is" : "articles are"} still being indexed
        </p>
      ) : null}
      <ul className="mt-7 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
        {starterQuestions(library.recentTitles).map((question, index) => (
          <motion.li key={question} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * index }} className="min-w-0">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPick(question)}
              className="group flex h-full w-full items-start justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 text-left text-sm text-foreground/90 transition-colors hover:border-brand/50 hover:bg-surface-raised disabled:pointer-events-none disabled:opacity-50"
            >
              <span className="min-w-0 break-words">{question}</span>
              <ArrowRight className="mt-0.5 size-4 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden />
            </button>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

function starterQuestions(recentTitles: string[]): string[] {
  const fromTitles = recentTitles.slice(0, 2).map((title) => `What are the key takeaways from "${title}"?`);
  return [...fromTitles, ...GENERAL_QUESTIONS].slice(0, MAX_STARTERS);
}
