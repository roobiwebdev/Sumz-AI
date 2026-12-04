"use client";

import { ExternalLink, Share2 } from "lucide-react";
import { motion } from "motion/react";
import { CopyButton } from "@/components/ui/copy-button";
import { IconButton } from "@/components/ui/icon-button";
import { Typewriter } from "@/components/ui/typewriter";
import { SummarySections } from "@/components/summary/summary-sections";
import { displayHost } from "@/lib/url";
import type { SummaryItem } from "@/server/summaries";
import { SourceBadge } from "./source-badge";

/**
 * SOURCE OF TRUTH KEYWORDS: SummaryCard, active summary, summary reader, labelled sections, share button
 * WHAT:  The open summary in the library: title, source, labelled sentences, copy and share controls.
 * WHY:   Fresh summaries type themselves out; older ones render instantly.
 * WHERE: src/components/app/summarizer.tsx.
 */
export function SummaryCard({ item, fresh, onShare }: { item: SummaryItem; fresh: boolean; onShare: () => void }) {
  const shared = item.shareSlug !== null;
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.35 }}
      aria-live="polite"
      className="rounded-3xl border border-border bg-surface/90 p-6 shadow-2xl shadow-black/40 backdrop-blur sm:p-7"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold tracking-[0.18em] text-subtle uppercase">
              Article <span className="text-gradient-accent">summary</span>
            </p>
            <SourceBadge source={item.source} />
          </div>
          {item.title ? <h2 className="mt-2 font-display text-lg leading-snug font-bold text-balance">{item.title}</h2> : null}
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1.5 inline-flex max-w-full items-center gap-1.5 text-sm text-accent-soft hover:underline"
          >
            <span className="truncate">{displayHost(item.url)}</span>
            <ExternalLink className="size-3.5 shrink-0" />
          </a>
        </div>
        <div className="flex shrink-0 gap-2">
          <IconButton label={shared ? "Manage public link" : "Share summary"} tone={shared ? "active" : "neutral"} onClick={onShare}>
            <Share2 className="size-4" />
          </IconButton>
          <CopyButton text={item.content} label="Copy summary" />
        </div>
      </div>
      <SummarySections
        content={item.content}
        className="mt-6"
        renderText={fresh ? (text) => <Typewriter text={text} /> : undefined}
      />
    </motion.section>
  );
}
