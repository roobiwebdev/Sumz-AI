import { Globe, Sparkles } from "lucide-react";
import type { TabInfo } from "../lib/tab";
import { Button, Card, hostOf } from "./ui";

/**
 * SOURCE OF TRUTH KEYWORDS: TabCard, idle state, current page, Summarize this page
 * WHAT:  The idle view: which page is open and the Summarize button.
 * WHY:   Without the tabs permission the URL is hidden until the user invokes Sumz on the tab, so the card says
 *        how to grant access instead of showing a blank.
 * WHERE: extension/components/panel.tsx.
 */
export function TabCard({ tab, onSummarize }: { tab: TabInfo | null; onSummarize: () => void }) {
  const known = Boolean(tab?.url);
  return (
    <Card className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -top-16 -right-16 size-40 rounded-full bg-brand/15 blur-3xl" />
      <p className="text-[11px] font-semibold tracking-[0.16em] text-subtle uppercase">This page</p>
      <div className="mt-3 flex items-start gap-3">
        <span className="rounded-xl border border-border bg-surface-raised p-2 text-muted">
          <Globe className="size-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="line-clamp-2 text-sm font-semibold">{tab?.title || "Current tab"}</p>
          <p className="mt-0.5 truncate text-xs text-subtle">{known && tab?.url ? hostOf(tab.url) : "Click the Sumz icon on this page to let Sumz read it"}</p>
        </div>
      </div>
      <Button className="mt-4 h-11 w-full" onClick={onSummarize} disabled={!tab}>
        <Sparkles className="size-4" aria-hidden />
        Summarize this page
      </Button>
      <p className="mt-2.5 text-center text-[11px] text-subtle">
        or press <kbd className="rounded border border-border bg-surface-raised px-1 py-0.5 font-sans">Alt+Shift+S</kbd>
      </p>
    </Card>
  );
}
