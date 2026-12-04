"use client";

import { ExternalLink, X } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { hostnameOf, type Citation } from "@/lib/chat";

/**
 * SOURCE OF TRUTH KEYWORDS: SourceCard, citation detail, source snippet, open original article
 * WHAT:  The card a citation chip opens: source number, title, site, the quoted passage and a link out.
 * WHY:   Lets the reader check a claim against the passage it came from without leaving the chat.
 * WHERE: src/components/app/chat/chat-message.tsx.
 */
export function SourceCard({ citation, onClose }: { citation: Citation; onClose: () => void }) {
  return (
    <motion.aside
      initial={{ opacity: 0, y: -6, height: 0 }}
      animate={{ opacity: 1, y: 0, height: "auto" }}
      exit={{ opacity: 0, y: -6, height: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      aria-label={`Source ${citation.n}`}
      className="overflow-hidden"
    >
      <div className="relative rounded-2xl border border-brand/30 bg-background/60 p-4 pr-12 shadow-xl shadow-black/30">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close source"
          className="absolute top-3 right-3 inline-flex size-7 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-surface-raised hover:text-foreground"
        >
          <X className="size-4" />
        </button>
        <p className="flex items-center gap-2 text-xs text-subtle">
          <SourceNumber n={citation.n} active />
          <span className="truncate">{hostnameOf(citation.url)}</span>
        </p>
        <h3 className="mt-2 font-display text-sm leading-snug font-bold text-balance">{citation.title}</h3>
        <blockquote className="mt-2 border-l-2 border-brand/50 pl-3 text-sm leading-relaxed text-muted">{citation.snippet}</blockquote>
        <a
          href={citation.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent-soft hover:underline"
        >
          Open original article
          <ExternalLink className="size-3.5" aria-hidden />
        </a>
      </div>
    </motion.aside>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: SourceList, cited sources, sources row, citation list
 * WHAT:  The compact list of sources an answer actually cited, each toggling its SourceCard.
 * WHY:   Gives every answer a visible bibliography, also reachable by keyboard without hunting for chips.
 * WHERE: src/components/app/chat/chat-message.tsx.
 */
export function SourceList({ sources, openSource, onToggle }: { sources: Citation[]; openSource: number | null; onToggle: (n: number) => void }) {
  return (
    <div>
      <p className="text-[0.7rem] font-semibold tracking-[0.16em] text-subtle uppercase">Sources</p>
      <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {sources.map((source) => (
          <li key={source.n} className="min-w-0">
            <button
              type="button"
              onClick={() => onToggle(source.n)}
              aria-expanded={openSource === source.n}
              className={cn(
                "flex w-full min-w-0 items-center gap-2.5 rounded-xl border bg-surface px-3 py-2 text-left transition-colors",
                openSource === source.n ? "border-brand/50" : "border-border hover:border-border-strong",
              )}
            >
              <SourceNumber n={source.n} active={openSource === source.n} />
              <span className="min-w-0">
                <span className="block truncate text-xs font-medium text-foreground">{source.title}</span>
                <span className="block truncate text-[0.7rem] text-subtle">{hostnameOf(source.url)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SourceNumber({ n, active }: { n: number; active: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex size-5 shrink-0 items-center justify-center rounded-md text-[0.7rem] font-semibold tabular-nums",
        active ? "bg-brand-gradient text-background" : "bg-brand/15 text-brand",
      )}
    >
      {n}
    </span>
  );
}
