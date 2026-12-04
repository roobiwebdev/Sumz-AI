"use client";

import { motion } from "motion/react";
import type { ImportJobView } from "@/lib/import-view";
import { cn } from "@/lib/cn";

type Counts = Pick<ImportJobView, "total" | "succeeded" | "failed" | "skipped">;

function percent(part: number, total: number): string {
  return `${total > 0 ? (part / total) * 100 : 0}%`;
}

/**
 * SOURCE OF TRUTH KEYWORDS: ImportProgressBar, import progress, segmented progress bar, succeeded failed skipped
 * WHAT:  A segmented bar (summarized, failed, skipped) that animates as counts change, with a moving sheen
 *        while the import is still running.
 * WHY:   One look tells how far an import got and how it went; the sheen shows it is alive between polls.
 * WHERE: import-history.tsx (compact) and import-detail.tsx (large).
 */
export function ImportProgressBar({ counts, active, size = "sm", label }: { counts: Counts; active: boolean; size?: "sm" | "lg"; label: string }) {
  const done = counts.succeeded + counts.failed + counts.skipped;
  const segments = [
    { key: "succeeded", value: counts.succeeded, className: "bg-brand-gradient" },
    { key: "failed", value: counts.failed, className: "bg-danger" },
    { key: "skipped", value: counts.skipped, className: "bg-subtle/60" },
  ];
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={counts.total}
      aria-valuenow={done}
      className={cn("relative flex w-full overflow-hidden rounded-full bg-foreground/8", size === "lg" ? "h-3.5 p-0.5" : "h-1.5")}
    >
      {segments.map((segment) => (
        <motion.span
          key={segment.key}
          className={cn("h-full first:rounded-l-full last:rounded-r-full", segment.className, size === "lg" && segment.key === "succeeded" && "shadow-ember")}
          initial={false}
          animate={{ width: percent(segment.value, counts.total) }}
          transition={{ type: "spring", stiffness: 120, damping: 24 }}
        />
      ))}
      {active ? (
        <motion.span
          aria-hidden
          className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-brand/30 to-transparent"
          initial={{ x: "-100%" }}
          animate={{ x: "300%" }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
        />
      ) : null}
    </div>
  );
}
