"use client";

import { ArrowUpRight, Share2 } from "lucide-react";
import { motion } from "motion/react";
import { Card } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { IconButton } from "@/components/ui/icon-button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Typewriter } from "@/components/ui/typewriter";
import { SiteFavicon } from "@/components/summary/site-favicon";
import { SummarySections } from "@/components/summary/summary-sections";
import { displayHost } from "@/lib/url";
import type { SummaryItem } from "@/server/summaries";
import { SourceBadge } from "./source-badge";

const MotionCard = motion.create(Card);

/**
 * SOURCE OF TRUTH KEYWORDS: SummaryCard, active summary, summary reader, labelled sections, share button
 * WHAT:  The open summary in the library: site, title, labelled sentences, copy and share controls.
 * WHY:   Fresh summaries type themselves out; older ones render instantly.
 * WHERE: src/components/app/summarizer.tsx.
 */
export function SummaryCard({ item, fresh, onShare }: { item: SummaryItem; fresh: boolean; onShare: () => void }) {
  const shared = item.shareSlug !== null;
  const host = displayHost(item.url);
  return (
    <MotionCard
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="p-5 sm:p-7"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="inline-flex size-7 items-center justify-center rounded-lg border border-border bg-surface-raised">
              <SiteFavicon host={host} className="size-4" />
            </span>
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-w-0 items-center gap-1 font-medium hover:text-brand">
              <span className="truncate">{host}</span>
              <ArrowUpRight aria-hidden className="size-3.5 shrink-0" />
            </a>
            <SourceBadge source={item.source} />
          </div>
          <h2 className="mt-3 font-display text-xl leading-snug font-bold tracking-tight text-balance sm:text-2xl">{item.title ?? host}</h2>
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
        className="mt-6 border-t border-border pt-6"
        renderText={fresh ? (text) => <Typewriter text={text} /> : undefined}
      />
    </MotionCard>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: SummaryCardSkeleton, summarizing placeholder, pending summary, loading card
 * WHAT:  The result card's shape while a summary is being written.
 * WHERE: src/components/app/summarizer.tsx while the summarize action is pending.
 */
export function SummaryCardSkeleton() {
  return (
    <MotionCard initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="p-5 sm:p-7">
      <div className="flex items-center gap-2 text-sm text-muted">
        <Spinner className="size-4" />
        Reading the article and writing three sentences…
      </div>
      <Skeleton className="mt-4 h-7 w-2/3" />
      <div className="mt-6 space-y-6 border-t border-border pt-6">
        {["main", "facts", "why"].map((key) => (
          <div key={key} className="space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        ))}
      </div>
    </MotionCard>
  );
}
