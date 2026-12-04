import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { formatMetric, type MetricFormat } from "@/lib/metric-format";
import { cn } from "@/lib/cn";
import { Sparkline } from "./charts/sparkline";
import type { ChartTone } from "./charts/tones";

type Direction = "up" | "down" | "flat";

const FLAT_THRESHOLD = 0.005;

/**
 * SOURCE OF TRUTH KEYWORDS: KpiCard, metric card, delta vs previous period, trend arrow, better when lower, stat tile
 * WHAT:  One headline number with its change against the previous period and an optional sparkline.
 * WHY:   The delta is colored by whether the change is good (spend and latency are better when they
 *        fall), not just by its sign, and stated in text for screen readers.
 * WHERE: src/components/admin/kpi-grid.tsx.
 */
export function KpiCard({
  label,
  value,
  previous,
  format,
  betterWhen = "up",
  trend,
  tone = "brand",
}: {
  label: string;
  value: number | null;
  previous: number | null;
  format: MetricFormat;
  betterWhen?: "up" | "down";
  trend?: number[];
  tone?: ChartTone;
}) {
  const change = relativeChange(value, previous);
  const direction = directionOf(change);
  const good = direction === "flat" ? null : direction === betterWhen;
  const Icon = direction === "up" ? ArrowUpRight : direction === "down" ? ArrowDownRight : Minus;
  return (
    <div className="relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface/80 p-4 sm:p-5">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-2 font-display text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">{formatMetric(value, format)}</p>
      <p className={cn("mt-1 flex items-center gap-1 text-xs tabular-nums", good === null ? "text-subtle" : good ? "text-success" : "text-danger")}>
        <Icon className="size-3.5" aria-hidden />
        {change === null ? "no prior data" : `${formatMetric(Math.abs(change), "percent")} vs previous`}
        <span className="sr-only">{good === null ? "" : good ? "(improvement)" : "(worse)"}</span>
      </p>
      {trend ? <Sparkline values={trend} tone={tone} className="mt-auto -mb-1 pt-3" /> : null}
    </div>
  );
}

function relativeChange(value: number | null, previous: number | null): number | null {
  if (value === null || previous === null || previous === 0) return null;
  return (value - previous) / previous;
}

function directionOf(change: number | null): Direction {
  if (change === null || Math.abs(change) < FLAT_THRESHOLD) return "flat";
  return change > 0 ? "up" : "down";
}
