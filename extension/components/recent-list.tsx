import { ChevronRight, History } from "lucide-react";
import type { ExtensionSummary } from "../lib/contract";
import { hostOf } from "./ui";

/**
 * SOURCE OF TRUTH KEYWORDS: RecentList, recent summaries, last 5, history, library preview
 * WHAT:  The five latest summaries from any channel; clicking one opens it in the panel.
 * WHERE: extension/components/panel.tsx.
 */
export function RecentList({ summaries, loaded, onOpen, disabled }: { summaries: ExtensionSummary[]; loaded: boolean; onOpen: (s: ExtensionSummary) => void; disabled: boolean }) {
  return (
    <section aria-labelledby="recent-heading" className="pt-2">
      <h2 id="recent-heading" className="flex items-center gap-1.5 px-1 text-[11px] font-semibold tracking-[0.16em] text-subtle uppercase">
        <History className="size-3.5" aria-hidden /> Recent
      </h2>
      {!loaded ? <RecentSkeleton /> : null}
      {loaded && summaries.length === 0 ? <p className="mt-3 rounded-2xl border border-dashed border-border px-4 py-5 text-center text-xs text-subtle">Your summaries will show up here.</p> : null}
      <ul className="mt-2 space-y-1.5">
        {summaries.map((summary) => (
          <li key={summary.id}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onOpen(summary)}
              className="group flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left transition-colors hover:border-border hover:bg-surface disabled:opacity-50"
            >
              <span className="min-w-0 flex-1">
                <span className="line-clamp-1 text-sm font-medium">{summary.title ?? hostOf(summary.url)}</span>
                <span className="mt-0.5 block truncate text-xs text-subtle">
                  {hostOf(summary.url)} · {timeAgo(summary.createdAt)}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function RecentSkeleton() {
  return (
    <div className="mt-3 space-y-3 px-3" aria-hidden>
      {[0, 1, 2].map((row) => (
        <div key={row} className="space-y-1.5">
          <div className="h-3 w-3/4 animate-pulse rounded-full bg-surface-raised" />
          <div className="h-2.5 w-1/3 animate-pulse rounded-full bg-surface-raised" />
        </div>
      ))}
    </div>
  );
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
