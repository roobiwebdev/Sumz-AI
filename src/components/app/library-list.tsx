"use client";

import { Search, Share2, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useDeferredValue, useMemo, useState } from "react";
import { CopyButton } from "@/components/ui/copy-button";
import { IconButton } from "@/components/ui/icon-button";
import { cn } from "@/lib/cn";
import { displayHost } from "@/lib/url";
import type { SummaryItem } from "@/server/summaries";
import { SourceBadge } from "./source-badge";

const timeFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

type LibraryHandlers = {
  onOpen: (id: string) => void;
  onShare: (item: SummaryItem) => void;
  onDelete: (id: string) => void;
};

/**
 * SOURCE OF TRUTH KEYWORDS: LibraryList, library, history, saved summaries, search, filter, share, delete
 * WHAT:  The user's saved summaries with a client-side search over title and link, plus per-row
 *        share, copy-link and delete controls.
 * WHY:   The library is the product's home screen; filtering locally is instant for the 50 most recent.
 * WHERE: src/components/app/summarizer.tsx.
 */
export function LibraryList({ items, activeId, ...handlers }: { items: SummaryItem[]; activeId: string | null } & LibraryHandlers) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const visible = useMemo(() => filterItems(items, deferredQuery), [items, deferredQuery]);
  const sharedCount = items.filter((item) => item.shareSlug).length;

  return (
    <section aria-labelledby="library-heading">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <h2 id="library-heading" className="font-display text-lg font-bold">
          Library
        </h2>
        <span className="text-xs text-subtle">
          {items.length} saved{sharedCount > 0 ? ` · ${sharedCount} shared` : ""}
        </span>
      </div>
      {items.length === 0 ? (
        <EmptyLibrary />
      ) : (
        <>
          <SearchBox value={query} onChange={setQuery} />
          <p className="sr-only" aria-live="polite">
            {query ? `${visible.length} of ${items.length} summaries match` : ""}
          </p>
          {visible.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-dashed border-border px-6 py-10 text-center text-sm text-subtle">
              Nothing matches “{query}”.
            </div>
          ) : (
            <ul className="scrollbar-brand mt-3 max-h-[32rem] space-y-2 overflow-y-auto pr-1">
              <AnimatePresence initial={false}>
                {visible.map((item) => (
                  <LibraryRow key={item.id} item={item} active={item.id === activeId} {...handlers} />
                ))}
              </AnimatePresence>
            </ul>
          )}
        </>
      )}
    </section>
  );
}

function filterItems(items: SummaryItem[], query: string): SummaryItem[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return items;
  return items.filter((item) => `${item.title ?? ""} ${item.url}`.toLowerCase().includes(needle));
}

function SearchBox({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="relative mt-4">
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search by title or link"
        aria-label="Search your library"
        className="h-11 w-full rounded-2xl border border-border bg-surface pr-10 pl-10 text-base text-foreground transition-colors placeholder:text-subtle focus:border-brand/60 focus:ring-4 focus:ring-brand/10 focus:outline-none sm:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute top-1/2 right-2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-subtle hover:bg-surface-raised hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}

function EmptyLibrary() {
  return (
    <div className="mt-4 rounded-3xl border border-dashed border-border px-6 py-12 text-center">
      <p className="font-medium">No summaries yet</p>
      <p className="mt-1 text-sm text-subtle">Paste your first article link above.</p>
    </div>
  );
}

function LibraryRow({ item, active, onOpen, onShare, onDelete }: { item: SummaryItem; active: boolean } & LibraryHandlers) {
  const shared = item.shareSlug !== null;
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className={cn(
        "flex items-center gap-2 rounded-2xl border bg-surface px-3 py-3 transition-colors sm:gap-3 sm:px-4",
        active ? "border-brand/50" : "border-border hover:border-border-strong",
      )}
    >
      <button type="button" onClick={() => onOpen(item.id)} aria-current={active ? "true" : undefined} className="min-w-0 flex-1 text-left">
        <span className="block truncate text-sm text-foreground">{item.title ?? displayHost(item.url)}</span>
        <span className="mt-1 flex min-w-0 items-center gap-2 text-xs text-subtle">
          <SourceBadge source={item.source} />
          {shared ? <span className="shrink-0 font-medium text-brand">Shared</span> : null}
          <span className="truncate">{displayHost(item.url)}</span>
          <span className="ml-auto hidden shrink-0 sm:inline">{timeFormat.format(new Date(item.createdAt))}</span>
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
