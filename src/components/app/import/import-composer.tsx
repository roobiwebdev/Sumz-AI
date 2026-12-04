"use client";

import { Gauge, Link2, Rss, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import { useId, useMemo, useState } from "react";
import { FormAlert } from "@/components/auth/auth-card";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { FeedForm } from "./feed-form";
import { LinkForm } from "./link-form";

type Tab = "links" | "feed";

const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: "links", label: "Links", icon: Link2 },
  { id: "feed", label: "RSS feed", icon: Rss },
];

export type ImportLimits = { maxItems: number; quotaLeft: number; quotaLimit: number };

/**
 * SOURCE OF TRUTH KEYWORDS: ImportComposer, new import form, Links tab, RSS feed tab, quota remaining, import tabs
 * WHAT:  The "new import" card: Links | RSS feed tabs over the two forms, with today's remaining summaries.
 * WHY:   Both sources end in the same import queue, so they share one card, one quota line and one limit.
 * WHERE: src/app/app/import/page.tsx.
 */
export function ImportComposer({ limits, knownUrls, configured }: { limits: ImportLimits; knownUrls: string[]; configured: boolean }) {
  const [tab, setTab] = useState<Tab>("links");
  const known = useMemo(() => new Set(knownUrls), [knownUrls]);
  const baseId = useId();
  return (
    <Card tone="glow" role="region" aria-label="New import" className="p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Import source" className="flex rounded-xl border border-border bg-surface-raised p-1">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`${baseId}-${item.id}-tab`}
              aria-selected={tab === item.id}
              aria-controls={`${baseId}-${item.id}-panel`}
              onClick={() => setTab(item.id)}
              className={cn(
                "relative flex h-9 items-center gap-1.5 rounded-lg px-4 text-sm font-semibold transition-colors",
                tab === item.id ? "text-background" : "text-muted hover:text-foreground",
              )}
            >
              {tab === item.id ? (
                <motion.span
                  layoutId={`${baseId}-pill`}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 rounded-lg bg-foreground shadow-sm"
                />
              ) : null}
              <item.icon className={cn("relative size-4", tab === item.id && "text-brand")} aria-hidden />
              <span className="relative">{item.label}</span>
            </button>
          ))}
        </div>
        <QuotaMeter left={limits.quotaLeft} limit={limits.quotaLimit} />
      </div>
      {!configured ? (
        <div className="mt-5">
          <FormAlert>The summarizer isn&apos;t connected yet. Add OPENAI_API_KEY to the server environment.</FormAlert>
        </div>
      ) : null}
      <div role="tabpanel" id={`${baseId}-${tab}-panel`} aria-labelledby={`${baseId}-${tab}-tab`} className="mt-5">
        {tab === "links" ? <LinkForm limits={limits} known={known} disabled={!configured} /> : <FeedForm limits={limits} disabled={!configured} />}
      </div>
    </Card>
  );
}

function QuotaMeter({ left, limit }: { left: number; limit: number }) {
  return (
    <div className="flex items-center gap-3 text-xs text-muted">
      <Gauge className="size-4 text-brand" aria-hidden />
      <span>
        <span className="font-semibold text-foreground tabular-nums">{left}</span> of {limit} summaries left today
      </span>
      <span className="h-1.5 w-20 overflow-hidden rounded-full bg-foreground/10">
        <span className="block h-full rounded-full bg-brand-gradient" style={{ width: `${limit > 0 ? (left / limit) * 100 : 0}%` }} />
      </span>
    </div>
  );
}
