"use client";

import { Share2, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { SiteFavicon } from "@/components/summary/site-favicon";
import { Badge } from "@/components/ui/badge";
import { CopyButton } from "@/components/ui/copy-button";
import { IconButton } from "@/components/ui/icon-button";
import { cn } from "@/lib/cn";
import { formatAge } from "@/lib/metric-format";
import { displayHost } from "@/lib/url";
import type { SummaryItem } from "@/server/summaries";
import { SourceBadge } from "./source-badge";

const MS_PER_MINUTE = 60_000;
const RELATIVE_TIME_DAYS = 7;
const MS_PER_DAY = 86_400_000;
const fullTimeFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });
const shortDateFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });

export type LibraryHandlers = {
  onOpen: (id: string) => void;
  onShare: (item: SummaryItem) => void;
  onDelete: (id: string) => void;
};

/**
 * SOURCE OF TRUTH KEYWORDS: LibraryRow, library item, summary row, favicon, relative time, row actions
 * WHAT:  One saved summary in the library: favicon tile, title, domain and age, source and shared
 *        markers, then share, copy-link and delete actions.
 * WHY:   Rows are the library's main scanning surface; the whole text block opens the summary.
 * WHERE: src/components/app/library-list.tsx.
 */
export function LibraryRow({ item, active, onOpen, onShare, onDelete }: { item: SummaryItem; active: boolean } & LibraryHandlers) {
  const shared = item.shareSlug !== null;
  const host = displayHost(item.url);
  const created = new Date(item.createdAt);
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.2 }}
      className={cn(
        "group flex items-center gap-2 rounded-2xl border px-2.5 py-2.5 transition-colors sm:gap-3 sm:px-3",
        active ? "border-brand/40 bg-brand/5" : "border-transparent hover:border-border hover:bg-surface-raised/60",
      )}
    >
      <button type="button" onClick={() => onOpen(item.id)} aria-current={active ? "true" : undefined} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-raised">
          <SiteFavicon host={host} className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-foreground">{item.title ?? host}</span>
          <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-subtle">
            <span className="truncate">{host}</span>
            <span aria-hidden>·</span>
            <time dateTime={created.toISOString()} title={fullTimeFormat.format(created)} className="shrink-0" suppressHydrationWarning>
              {relativeTime(created)}
            </time>
          </span>
        </span>
        <span className="hidden shrink-0 items-center gap-1.5 md:flex">
          {shared ? <Badge tone="brand">Shared</Badge> : null}
          <SourceBadge source={item.source} />
        </span>
      </button>
      <IconButton label={shared ? "Manage public link" : "Share summary"} tone={shared ? "active" : "neutral"} onClick={() => onShare(item)}>
        <Share2 className="size-4" />
      </IconButton>
      <span className="hidden sm:contents">
        <CopyButton text={item.url} label="Copy article link" />
      </span>
      <IconButton label="Delete summary" tone="danger" onClick={() => onDelete(item.id)}>
        <Trash2 className="size-4" />
      </IconButton>
    </motion.li>
  );
}

function relativeTime(date: Date): string {
  const age = Date.now() - date.getTime();
  if (age < MS_PER_MINUTE) return "just now";
  if (age < RELATIVE_TIME_DAYS * MS_PER_DAY) return `${formatAge(date.getTime())} ago`;
  return shortDateFormat.format(date);
}
