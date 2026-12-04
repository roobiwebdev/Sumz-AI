"use client";

import { AnimatePresence } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { deleteSummaryAction, summarizeAction } from "@/app/app/actions";
import { displayHost } from "@/lib/url";
import type { SummaryItem } from "@/server/summaries";
import { LibraryList } from "./library-list";
import { ShareDialog } from "./share-dialog";
import { SummarizeForm } from "./summarize-form";
import { SummaryCard, SummaryCardSkeleton } from "./summary-card";

type ShareTarget = { id: string; title: string };

/**
 * SOURCE OF TRUTH KEYWORDS: Summarizer, library page, summarize flow, active summary, share target, history state, ?summarize=
 * WHAT:  The signed-in home: summarize a link, read the open summary, browse, share and delete the library.
 * WHY:   Owns the list state so a new summary, a share and a delete show at once without a reload. A
 *        `?summarize=<url>` link (from the ⌘K palette) fills the composer and submits it once.
 * WHERE: src/app/app/page.tsx.
 */
export function Summarizer({
  initialItems,
  usage,
  configured,
  autoSummarizeUrl,
}: {
  initialItems: SummaryItem[];
  usage: { used: number; limit: number };
  configured: boolean;
  autoSummarizeUrl: string | null;
}) {
  const [url, setUrl] = useState(autoSummarizeUrl ?? "");
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState(initialItems);
  const [used, setUsed] = useState(usage.used);
  const [activeId, setActiveId] = useState<string | null>(initialItems[0]?.id ?? null);
  const [freshId, setFreshId] = useState<string | null>(null);
  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);
  const [pending, startTransition] = useTransition();
  const [, startDelete] = useTransition();

  const active = items.find((i) => i.id === activeId) ?? null;
  const remaining = Math.max(0, usage.limit - used);

  function summarize(link: string) {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const result = await summarizeAction(link);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setItems((prev) => [result.summary, ...prev]);
      setActiveId(result.summary.id);
      setFreshId(result.summary.id);
      setUsed((u) => u + 1);
      setUrl("");
    });
  }

  useAutoSummarize(autoSummarizeUrl, (link) => {
    setUrl(link);
    if (configured) summarize(link);
  });

  function remove(id: string) {
    setItems((prev) => prev.filter((i) => i.id !== id));
    if (activeId === id) setActiveId(null);
    startDelete(() => deleteSummaryAction(id));
  }

  function openShare(item: SummaryItem) {
    setShareTarget({ id: item.id, title: item.title ?? displayHost(item.url) });
  }

  function updateSlug(id: string, slug: string | null) {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, shareSlug: slug } : item)));
  }

  return (
    <div className="space-y-8">
      <SummarizeForm
        url={url}
        onUrlChange={setUrl}
        pending={pending}
        configured={configured}
        error={error}
        remaining={remaining}
        limit={usage.limit}
        onSubmit={summarize}
      />
      <div aria-live="polite" aria-busy={pending}>
        <AnimatePresence mode="wait">
          {pending ? (
            <SummaryCardSkeleton key="pending" />
          ) : active ? (
            <SummaryCard key={active.id} item={active} fresh={active.id === freshId} onShare={() => openShare(active)} />
          ) : null}
        </AnimatePresence>
      </div>
      <LibraryList items={items} activeId={activeId} onOpen={setActiveId} onShare={openShare} onDelete={remove} />
      <ShareDialog target={shareTarget} onClose={() => setShareTarget(null)} onSlugChange={updateSlug} />
    </div>
  );
}

/**
 * Submits a `?summarize=` link once per distinct value, then strips the param so a refresh or a back
 * navigation can't submit it again. The ref survives React's dev double-effect, so it never fires twice.
 */
function useAutoSummarize(link: string | null, start: (link: string) => void): void {
  const router = useRouter();
  const handled = useRef<string | null>(null);
  const startRef = useRef(start);
  useEffect(() => {
    startRef.current = start;
  });
  useEffect(() => {
    if (!link || handled.current === link) return;
    handled.current = link;
    startRef.current(link);
    router.replace("/app", { scroll: false });
  }, [link, router]);
}
