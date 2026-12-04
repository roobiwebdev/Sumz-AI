import { Globe, Sparkles } from "lucide-react";
import type { TabInfo } from "../lib/tab";
import { Badge, Button, Card, IconChip, Kbd, MonoLabel, hostOf } from "./ui";

/**
 * SOURCE OF TRUTH KEYWORDS: TabCard, idle state, current page, Summarize this page
 * WHAT:  The idle view: which page is open and the Summarize button.
 * WHY:   Without the tabs permission the URL is hidden until the user invokes Sumz on the tab, so the card says
 *        how to grant access instead of showing a blank.
 * WHERE: extension/components/panel.tsx.
 */
export function TabCard({ tab, onSummarize }: { tab: TabInfo | null; onSummarize: () => void }) {
  const host = tab?.url ? hostOf(tab.url) : null;
  return (
    <Card tone="glow">
      <div className="flex items-center justify-between gap-2">
        <MonoLabel>This page</MonoLabel>
        {host ? <Badge tone="success">Ready</Badge> : <Badge>Needs access</Badge>}
      </div>
      <div className="mt-3 flex items-start gap-3">
        <IconChip className="border border-border bg-surface-raised text-muted">
          <Globe className="size-4" aria-hidden />
        </IconChip>
        <div className="min-w-0 pt-0.5">
          <p className="line-clamp-2 text-sm leading-snug font-semibold">{tab?.title || "Current tab"}</p>
          <p className="mt-0.5 truncate text-xs text-muted">{host ?? "Click the Sumz icon on this page to let Sumz read it"}</p>
        </div>
      </div>
      <Button className="mt-4 h-11 w-full" onClick={onSummarize} disabled={!tab}>
        <Sparkles className="size-4" aria-hidden />
        Summarize this page
      </Button>
      <p className="mt-3 text-center text-xs text-muted">
        or press <Kbd>Alt+Shift+S</Kbd>
      </p>
    </Card>
  );
}
