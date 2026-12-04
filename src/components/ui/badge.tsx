import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type BadgeTone = "neutral" | "brand" | "success" | "danger";

const tones: Record<BadgeTone, string> = {
  neutral: "border border-border text-muted",
  brand: "bg-brand/12 text-brand",
  success: "bg-success/12 text-success",
  danger: "bg-danger/12 text-danger",
};

/**
 * SOURCE OF TRUTH KEYWORDS: Badge, chip, pill, status label, delta, tag
 * WHAT:  A small rounded label in four tones.
 * WHY:   Status chips, deltas, source tags and "Shared" markers all share one shape.
 * WHERE: Library, import items, developers, admin, StatCard deltas.
 */
export function Badge({ tone = "neutral", className, ...props }: ComponentProps<"span"> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap", tones[tone], className)}
      {...props}
    />
  );
}
