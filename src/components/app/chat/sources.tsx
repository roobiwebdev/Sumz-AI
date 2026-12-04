"use client";

import { ArrowUpRight, X } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { hostnameOf, type Citation } from "@/lib/chat";
import { SourceFavicon } from "./source-favicon";

/**
 * SOURCE OF TRUTH KEYWORDS: SourceCard, citation detail, source snippet, open original article, source popover
 * WHAT:  The card a citation chip opens: source number, site icon and host, title, the quoted passage and a
 *        link to the original article.
 * WHY:   Lets the reader check a claim against the passage it came from without leaving the chat. It opens
 *        in place under the answer, which works the same with a mouse, a keyboard and a thumb.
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
      <div className="relative rounded-2xl glow-card p-4 pr-12 sm:p-5 sm:pr-14">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close source"
          className="absolute top-3 right-3 inline-flex size-8 items-center justify-center rounded-xl text-subtle transition-colors hover:bg-foreground/5 hover:text-foreground"
        >
          <X className="size-4" aria-hidden />
        </button>
        <p className="flex min-w-0 items-center gap-2 text-xs text-muted">
          <SourceNumber n={citation.n} active />
          <SourceFavicon url={citation.url} />
          <span className="truncate">{hostnameOf(citation.url)}</span>
        </p>
        <h3 className="mt-3 font-display text-base leading-snug font-bold tracking-tight text-balance">{citation.title}</h3>
        <blockquote className="mt-2.5 border-l-2 border-brand/60 pl-3 text-sm leading-relaxed text-muted">{citation.snippet}</blockquote>
        <a
          href={citation.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-1 rounded-lg text-sm font-semibold text-foreground underline decoration-brand/50 underline-offset-4 transition-colors hover:decoration-brand"
        >
          Open original article
          <ArrowUpRight className="size-4 text-brand" aria-hidden />
        </a>
      </div>
    </motion.aside>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: SourceStrip, cited sources, sources row, citation list, source chips, favicons
 * WHAT:  The row of sources an answer actually cited, each a chip with its number, site icon, title and host
 *        that toggles its SourceCard.
 * WHY:   Gives every answer a visible bibliography, also reachable by keyboard without hunting for chips.
 * WHERE: src/components/app/chat/chat-message.tsx.
 */
export function SourceStrip({ sources, openSource, onToggle }: { sources: Citation[]; openSource: number | null; onToggle: (n: number) => void }) {
  return (
    <div>
      <p className="font-mono text-[11px] tracking-wider text-subtle uppercase">
        {sources.length} {sources.length === 1 ? "source" : "sources"}
      </p>
      <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {sources.map((source) => (
          <li key={source.n} className="min-w-0">
            <SourceChip source={source} open={openSource === source.n} onClick={() => onToggle(source.n)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function SourceChip({ source, open, onClick }: { source: Citation; open: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      className={cn(
        "flex w-full min-w-0 items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-colors",
        open ? "border-brand/50 bg-brand/8" : "border-border bg-surface-raised/60 hover:border-border-strong hover:bg-surface-raised",
      )}
    >
      <SourceFavicon url={source.url} className="size-7 rounded-lg" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold text-foreground">{source.title}</span>
        <span className="block truncate text-[11px] text-subtle">{hostnameOf(source.url)}</span>
      </span>
      <SourceNumber n={source.n} active={open} />
    </button>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: SourceNumber, citation number, S1 badge, citation chip look
 * WHAT:  The small "S1" tag used on citation chips, source chips and the source card.
 * WHY:   The same label everywhere tells the reader which chip belongs to which source.
 * WHERE: answer-text.tsx, sources.tsx.
 */
export function SourceNumber({ n, active }: { n: number; active: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center justify-center rounded-md px-1.5 font-mono text-[10px] font-semibold tabular-nums",
        active ? "bg-brand-gradient text-on-brand" : "bg-brand/12 text-brand ring-1 ring-brand/25",
      )}
    >
      S{n}
    </span>
  );
}
