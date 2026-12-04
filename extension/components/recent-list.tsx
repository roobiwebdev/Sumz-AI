import { ChevronRight } from "lucide-react";
import { appLinks } from "../lib/config";
import type { ExtensionSummary } from "../lib/contract";
import { Card, hostOf } from "./ui";

/**
 * SOURCE OF TRUTH KEYWORDS: RecentList, recent summaries, last 5, history, library preview, View all
 * WHAT:  The five latest summaries from any channel; clicking one opens it in the panel.
 * WHERE: extension/components/panel.tsx.
 */
export function RecentList({ summaries, loaded, onOpen, disabled }: { summaries: ExtensionSummary[]; loaded: boolean; onOpen: (s: ExtensionSummary) => void; disabled: boolean }) {
  return (
    <Card aria-labelledby="recent-heading" className="px-2 pt-3.5 pb-2">
      <div className="flex items-center justify-between px-2">
        <h2 id="recent-heading" className="font-display text-base font-bold tracking-tight">
          Recent
        </h2>
        <a href={appLinks.library} target="_blank" rel="noreferrer" className="rounded-md text-xs font-medium text-brand hover:underline hover:underline-offset-4">
          View all
        </a>
      </div>
      {!loaded ? <RecentSkeleton /> : null}
      {loaded && summaries.length === 0 ? <p className="m-2 mt-3 rounded-2xl border border-dashed border-border-strong px-4 py-5 text-center text-xs text-muted">Your summaries will show up here.</p> : null}
      <ul className="mt-1.5 space-y-0.5">
        {summaries.map((summary) => (
          <li key={summary.id}>
            <RecentItem summary={summary} onOpen={onOpen} disabled={disabled} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function RecentItem({ summary, onOpen, disabled }: { summary: ExtensionSummary; onOpen: (s: ExtensionSummary) => void; disabled: boolean }) {
  const host = hostOf(summary.url);
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onOpen(summary)}
      className="group flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition-colors hover:bg-surface-raised disabled:opacity-50"
    >
      <span aria-hidden className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-raised font-mono text-[11px] font-medium text-muted uppercase">
        {initialsOf(host)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-1 text-sm font-medium">{summary.title ?? host}</span>
        <span className="mt-0.5 block truncate text-xs text-muted">
          {host} · {timeAgo(summary.createdAt)}
        </span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
    </button>
  );
}

function RecentSkeleton() {
  return (
    <div className="mt-3 space-y-3 px-2 pb-2" aria-hidden>
      {[0, 1, 2].map((row) => (
        <div key={row} className="flex items-center gap-3">
          <div className="size-9 animate-pulse rounded-xl bg-surface-raised" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3 w-3/4 animate-pulse rounded-full bg-surface-raised" />
            <div className="h-2.5 w-1/3 animate-pulse rounded-full bg-surface-raised" />
          </div>
        </div>
      ))}
    </div>
  );
}

function initialsOf(host: string): string {
  const name = host.split(".").find((part) => part.length > 0) ?? host;
  return name.slice(0, 2);
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function timeAgo(iso: string): string {
  const elapsed = Date.now() - new Date(iso).getTime();
  if (elapsed < MINUTE) return "just now";
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)}m ago`;
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)}h ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
