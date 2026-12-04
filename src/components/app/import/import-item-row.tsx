import { ChevronDown, ExternalLink } from "lucide-react";
import type { ImportItemView } from "@/lib/import-view";
import { splitSummary } from "@/lib/summary-sections";
import { cn } from "@/lib/cn";
import { StatusChip } from "./status-chip";

function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * SOURCE OF TRUTH KEYWORDS: ImportItemRow, import item, item status, item error, read summary, retry attempt
 * WHAT:  One link in an import: position, title or host, status chip, the reason it failed or was skipped,
 *        and (once summarized, or when it duplicated a saved summary) the summary itself, expandable.
 * WHY:   Users see why each link ended where it did and can read results without leaving the import.
 * WHERE: import-detail.tsx.
 */
export function ImportItemRow({ item }: { item: ImportItemView }) {
  const showMessage = item.errorMessage && item.status !== "succeeded";
  const retrying = item.status === "running" && item.attempts > 1;
  return (
    <div
      className={cn(
        "rounded-2xl border bg-surface px-4 py-3 transition-colors",
        item.status === "running" ? "border-brand/40" : item.status === "failed" ? "border-danger/25" : "border-border",
      )}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 w-6 shrink-0 text-right font-mono text-xs text-subtle tabular-nums">{item.position + 1}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <p className="min-w-0 flex-1 truncate text-sm font-medium">{item.summaryTitle ?? hostname(item.url)}</p>
            <StatusChip status={item.status} />
          </div>
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
            className="mt-0.5 flex max-w-full min-w-0 items-center gap-1 text-xs text-subtle hover:text-accent-soft"
          >
            <span className="truncate">{item.url}</span>
            <ExternalLink className="size-3 shrink-0" aria-hidden />
          </a>
          {showMessage ? (
            <p className={cn("mt-1.5 text-xs", item.status === "failed" || retrying ? "text-danger/90" : "text-muted")}>
              {retrying ? `Retrying (attempt ${item.attempts}): ` : null}
              {item.errorMessage}
            </p>
          ) : null}
          {item.summaryContent ? <SummaryDisclosure content={item.summaryContent} /> : null}
        </div>
      </div>
    </div>
  );
}

function SummaryDisclosure({ content }: { content: string }) {
  return (
    <details className="group mt-2">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-xs font-semibold text-brand hover:brightness-110 [&::-webkit-details-marker]:hidden">
        Read summary
        <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <dl className="mt-2 space-y-2 rounded-xl border border-border bg-background/50 p-3">
        {splitSummary(content).map((section, index) => (
          <div key={`${section.label}-${index}`}>
            <dt className="text-[11px] font-semibold tracking-wider text-subtle uppercase">{section.label}</dt>
            <dd className="mt-0.5 text-sm leading-relaxed text-foreground/90">{section.text}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
