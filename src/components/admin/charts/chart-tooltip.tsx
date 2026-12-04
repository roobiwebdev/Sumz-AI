import { formatMetric, type MetricFormat } from "@/lib/metric-format";
import { cn } from "@/lib/cn";
import type { ChartSeries } from "./series";
import { CHART_TONES } from "./tones";

/**
 * SOURCE OF TRUTH KEYWORDS: ChartTooltip, hover card, point values, tooltip position, chart readout
 * WHAT:  The floating card that lists every series value at the active x position.
 * WHY:   Flips to the left of the cursor past the middle so it never overflows the card on phones.
 *        It is aria-live so keyboard users hear the values as they step.
 * WHERE: LineChart, StackedBars.
 */
export function ChartTooltip({
  label,
  series,
  index,
  leftPercent,
  format,
  total,
}: {
  label: string;
  series: ChartSeries[];
  index: number;
  leftPercent: number;
  format: MetricFormat;
  total?: number;
}) {
  const flip = leftPercent > 50;
  return (
    <div
      aria-live="polite"
      className={cn(
        "pointer-events-none absolute top-2 z-10 min-w-40 rounded-xl border border-border-strong bg-surface-raised/95 px-3 py-2 text-xs shadow-xl backdrop-blur",
        flip ? "-translate-x-[calc(100%+12px)]" : "translate-x-3",
      )}
      style={{ left: `${leftPercent}%` }}
    >
      <p className="font-medium text-foreground">{label}</p>
      <ul className="mt-1.5 space-y-1">
        {series.map((entry) => (
          <li key={entry.key} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted">
              <span className={cn("size-2 rounded-full", CHART_TONES[entry.tone].swatch)} aria-hidden />
              {entry.label}
            </span>
            <span className="font-medium tabular-nums text-foreground">{formatMetric(entry.values[index] ?? 0, format)}</span>
          </li>
        ))}
      </ul>
      {total !== undefined ? (
        <p className="mt-1.5 flex justify-between border-t border-border pt-1.5 text-muted">
          Total <span className="font-medium tabular-nums text-foreground">{formatMetric(total, format)}</span>
        </p>
      ) : null}
    </div>
  );
}
