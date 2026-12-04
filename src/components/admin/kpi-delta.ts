import type { StatDelta } from "@/components/ui/stat-card";
import { formatMetric } from "@/lib/metric-format";

export type BetterWhen = "up" | "down";

const FLAT_THRESHOLD = 0.005;

/**
 * SOURCE OF TRUTH KEYWORDS: kpiDelta, relativeChange, delta vs previous period, better when lower, trend direction
 * WHAT:  Turns a KPI's current and previous value into the StatCard delta pill, or nothing when there is
 *        no prior data or the change is under half a percent.
 * WHY:   The pill is colored by whether the change is good (spend and latency are better when they fall),
 *        not just by its sign.
 * WHERE: KpiGrid, MetricStrip.
 */
export function kpiDelta(value: number | null, previous: number | null, betterWhen: BetterWhen): StatDelta | undefined {
  if (value === null || previous === null || previous === 0) return undefined;
  const change = (value - previous) / previous;
  if (Math.abs(change) < FLAT_THRESHOLD) return undefined;
  const direction = change > 0 ? "up" : "down";
  return { value: `${change > 0 ? "+" : "−"}${formatMetric(Math.abs(change), "percent")}`, direction, good: direction === betterWhen };
}
