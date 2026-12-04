import { cn } from "@/lib/cn";

/**
 * SOURCE OF TRUTH KEYWORDS: segmentedTrack, segmentedItem, segmented control, pill tabs, InsightX toggle, active pill
 * WHAT:  The segmented-control look: a track with a solid foreground pill on the active option.
 * WHY:   Admin sections, the range picker and the chart and domain switches are one control in four places.
 *        Plain strings (no "use client"), so server components such as RangeSwitcher can call them too.
 * WHERE: AdminNav, RangeSwitcher, SegmentedTabs.
 */
export const segmentedTrack = "inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1 [scrollbar-width:none]";

export function segmentedItem(active: boolean, size: "sm" | "md" = "md"): string {
  return cn(
    "inline-flex shrink-0 items-center gap-1.5 rounded-lg font-medium whitespace-nowrap tabular-nums transition-colors duration-200",
    size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm",
    active ? "bg-foreground text-background shadow-sm" : "text-muted hover:bg-foreground/5 hover:text-foreground",
  );
}
