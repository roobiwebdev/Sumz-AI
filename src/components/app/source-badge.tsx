import { Braces, Globe, Puzzle, Upload, Workflow, type LucideIcon } from "lucide-react";
import type { UsageChannel } from "@/db/schema";
import { cn } from "@/lib/cn";

/**
 * SOURCE OF TRUTH KEYWORDS: SUMMARY_SOURCES, source label, source icon, channel label, web, api, extension, import
 * WHAT:  The label, icon and icon tone for each place a summary can come from.
 * WHY:   The badge and the library's filter chips must name and draw sources the same way.
 * WHERE: SourceBadge, src/components/app/library-list.tsx (filter chips).
 */
export const SUMMARY_SOURCES: Record<UsageChannel, { label: string; icon: LucideIcon; tone: string }> = {
  web: { label: "Web", icon: Globe, tone: "text-muted" },
  api: { label: "API", icon: Braces, tone: "text-accent" },
  extension: { label: "Extension", icon: Puzzle, tone: "text-brand" },
  import: { label: "Import", icon: Upload, tone: "text-success" },
  system: { label: "System", icon: Workflow, tone: "text-subtle" },
};

/**
 * SOURCE OF TRUTH KEYWORDS: SourceBadge, summary source, channel badge, web, api, extension, import
 * WHAT:  A small chip naming where a summary came from, with a tinted icon.
 * WHY:   Summaries arrive from the web app, the API, the extension and bulk import; the library shows
 *        which so users can tell them apart. Text stays muted so it reads in both themes.
 * WHERE: src/components/app/library-list.tsx, src/components/app/summary-card.tsx.
 */
export function SourceBadge({ source, className }: { source: UsageChannel; className?: string }) {
  const { label, icon: Icon, tone } = SUMMARY_SOURCES[source];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-surface-raised px-1.5 py-0.5 text-[11px] font-medium text-muted",
        className,
      )}
    >
      <Icon aria-hidden className={cn("size-3", tone)} />
      {label}
    </span>
  );
}
