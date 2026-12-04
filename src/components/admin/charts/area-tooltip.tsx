import { formatMetric } from "@/lib/metric-format";
import { cn } from "@/lib/cn";
import type { PeriodSeries } from "./area-chart";

const FLIP_AFTER_PERCENT = 50;

/**
 * SOURCE OF TRUTH KEYWORDS: AreaTooltip, InsightX tooltip card, hovered value, previous period value, chart readout
 * WHAT:  The floating card for AreaChart: the bucket label, the value in large type and the previous
 *        period's value at the same position.
 * WHY:   One headline number reads faster than a legend list. It flips left past the middle so it never
 *        overflows on phones, and is aria-live so keyboard users hear each step.
 * WHERE: AreaChart.
 */
export function AreaTooltip({ label, series, index, leftPercent }: { label: string; series: PeriodSeries; index: number; leftPercent: number }) {
  const value = series.current[index] ?? 0;
  const previous = series.previous[index];
  return (
    <div
      aria-live="polite"
      className={cn(
        "pointer-events-none absolute top-1 z-10 min-w-36 rounded-xl border border-border-strong bg-surface-overlay px-3.5 py-2.5 shadow-xl",
        leftPercent > FLIP_AFTER_PERCENT ? "-translate-x-[calc(100%+14px)]" : "translate-x-3.5",
      )}
      style={{ left: `${leftPercent}%` }}
    >
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-0.5 font-display text-base font-bold whitespace-nowrap tabular-nums">
        {formatMetric(value, series.format)} <span className="text-sm font-medium text-muted">{series.unit}</span>
      </p>
      {previous !== undefined ? (
        <p className="mt-1 flex items-center gap-1.5 text-[11px] whitespace-nowrap text-muted">
          <span className="h-0.5 w-3 rounded-full bg-muted/60" aria-hidden />
          Previous {formatMetric(previous, series.format)}
        </p>
      ) : null}
    </div>
  );
}
