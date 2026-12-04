import { Braces, Globe, Puzzle, Upload, Workflow, type LucideIcon } from "lucide-react";
import type { UsageChannel } from "@/db/schema";
import { cn } from "@/lib/cn";

const SOURCES: Record<UsageChannel, { label: string; icon: LucideIcon; tone: string }> = {
  web: { label: "Web", icon: Globe, tone: "text-muted" },
  api: { label: "API", icon: Braces, tone: "text-accent-soft" },
  extension: { label: "Extension", icon: Puzzle, tone: "text-brand" },
  import: { label: "Import", icon: Upload, tone: "text-success" },
  system: { label: "System", icon: Workflow, tone: "text-subtle" },
};

/**
 * SOURCE OF TRUTH KEYWORDS: SourceBadge, summary source, channel badge, web, api, extension, import
 * WHAT:  A small pill naming where a summary came from.
 * WHY:   Summaries now arrive from the web app, the API, the extension and bulk import; the library
 *        shows which so users can tell them apart.
 * WHERE: src/components/app/library-list.tsx, src/components/app/summary-card.tsx.
 */
export function SourceBadge({ source, className }: { source: UsageChannel; className?: string }) {
  const { label, icon: Icon, tone } = SOURCES[source];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface-raised px-2 py-0.5 text-[11px] font-medium",
        tone,
        className,
      )}
    >
      <Icon aria-hidden className="size-3" />
      {label}
    </span>
  );
}
