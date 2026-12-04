"use client";

import { BookOpenText, Globe2, Search, X } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { useDeferredValue, useMemo, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/cn";
import type { SummaryItem } from "@/server/summaries";
import { LibraryRow, type LibraryHandlers } from "./library-row";
import { SUMMARY_SOURCES } from "./source-badge";

const FILTERABLE_SOURCES = ["web", "api", "extension", "import"] as const;

type LibraryFilter = "all" | "shared" | (typeof FILTERABLE_SOURCES)[number];

/**
 * SOURCE OF TRUTH KEYWORDS: LibraryList, library, history, saved summaries, search, source filter, shared filter
 * WHAT:  The user's saved summaries with client-side search (title and link), filter chips by source and
 *        "Shared", and per-row open, share, copy-link and delete controls.
 * WHY:   The library is the product's home screen; filtering locally is instant for the 50 most recent.
 * WHERE: src/components/app/summarizer.tsx.
 */
export function LibraryList({ items, activeId, ...handlers }: { items: SummaryItem[]; activeId: string | null } & LibraryHandlers) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<LibraryFilter>("all");
  const deferredQuery = useDeferredValue(query);
  const visible = useMemo(() => filterItems(items, deferredQuery, filter), [items, deferredQuery, filter]);
  const sharedCount = items.filter((item) => item.shareSlug).length;

  if (items.length === 0) return <EmptyLibrary />;

  function clear() {
    setQuery("");
    setFilter("all");
  }

  return (
    <section aria-labelledby="library-heading">
      <Card className="p-4 sm:p-6">
      <CardHeader
        title={<span id="library-heading">Your library</span>}
        action={
          <span className="text-xs text-subtle tabular-nums">
            {items.length} saved{sharedCount > 0 ? ` · ${sharedCount} shared` : ""}
          </span>
        }
      />
      <div className="mt-4 space-y-3">
        <SearchBox value={query} onChange={setQuery} />
        <FilterChips items={items} value={filter} onChange={setFilter} />
      </div>
      <p className="sr-only" aria-live="polite">
        {query || filter !== "all" ? `${visible.length} of ${items.length} summaries shown` : ""}
      </p>
      {visible.length === 0 ? (
        <NoMatches onClear={clear} />
      ) : (
        <ul className="scrollbar-brand mt-4 max-h-[36rem] space-y-1.5 overflow-y-auto pr-1">
          <AnimatePresence initial={false}>
            {visible.map((item) => (
              <LibraryRow key={item.id} item={item} active={item.id === activeId} {...handlers} />
            ))}
          </AnimatePresence>
        </ul>
      )}
      </Card>
    </section>
  );
}

function filterItems(items: SummaryItem[], query: string, filter: LibraryFilter): SummaryItem[] {
  const needle = query.trim().toLowerCase();
  return items.filter((item) => matchesFilter(item, filter) && (!needle || `${item.title ?? ""} ${item.url}`.toLowerCase().includes(needle)));
}

function matchesFilter(item: SummaryItem, filter: LibraryFilter): boolean {
  if (filter === "all") return true;
  if (filter === "shared") return item.shareSlug !== null;
  return item.source === filter;
}

function SearchBox({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="relative">
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search by title or link"
        aria-label="Search your library"
        className="h-11 w-full rounded-xl border border-border bg-background/60 pr-10 pl-10 text-base text-foreground transition-colors placeholder:text-subtle hover:border-border-strong focus:border-brand focus:ring-4 focus:ring-brand/15 focus:outline-none sm:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute top-1/2 right-2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-subtle hover:bg-surface-raised hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}

function FilterChips({ items, value, onChange }: { items: SummaryItem[]; value: LibraryFilter; onChange: (value: LibraryFilter) => void }) {
  const chips: Array<{ id: LibraryFilter; label: string; icon?: React.ReactNode; count: number }> = [
    { id: "all", label: "All", count: items.length },
    ...FILTERABLE_SOURCES.map((source) => {
      const { label, icon: Icon, tone } = SUMMARY_SOURCES[source];
      return { id: source, label, icon: <Icon aria-hidden className={cn("size-3.5", tone)} />, count: items.filter((item) => item.source === source).length };
    }),
    { id: "shared", label: "Shared", icon: <Globe2 aria-hidden className="size-3.5 text-brand" />, count: items.filter((item) => item.shareSlug).length },
  ];
  return (
    <div role="group" aria-label="Filter summaries" className="scrollbar-brand -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {chips.map((chip) => (
        <button
          key={chip.id}
          type="button"
          aria-pressed={value === chip.id}
          onClick={() => onChange(chip.id)}
          className={cn(
            "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors",
            value === chip.id ? "border-foreground bg-foreground text-background" : "border-border text-muted hover:border-border-strong hover:text-foreground",
          )}
        >
          {value === chip.id ? null : chip.icon}
          {chip.label}
          <span className={cn("tabular-nums", value === chip.id ? "text-background/70" : "text-subtle")}>{chip.count}</span>
        </button>
      ))}
    </div>
  );
}

function NoMatches({ onClear }: { onClear: () => void }) {
  return (
    <div className="mt-4 flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-10 text-center">
      <p className="text-sm font-medium">Nothing matches</p>
      <p className="mt-1 text-sm text-subtle">Try another word or a different filter.</p>
      <button type="button" onClick={onClear} className="mt-4 text-sm font-medium text-brand hover:underline">
        Clear search and filters
      </button>
    </div>
  );
}

function EmptyLibrary() {
  return (
    <EmptyState
      icon={BookOpenText}
      title="Your library is empty"
      description="Paste an article link above and its summary lands here. Got a reading list? Import it in one go."
      action={
        <ButtonLink href="/app/import" variant="outline" size="sm">
          Import links
        </ButtonLink>
      }
    />
  );
}
