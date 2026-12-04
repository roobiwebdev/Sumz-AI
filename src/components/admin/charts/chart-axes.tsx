import type { ReactNode } from "react";
import { formatMetric, type MetricFormat } from "@/lib/metric-format";
import { cn } from "@/lib/cn";
import { axisTicks, tickCount, yAt } from "./scale";

const X_LABELS = 5;

/**
 * SOURCE OF TRUTH KEYWORDS: ChartAxes, y axis ticks, x axis labels, gridlines, plot area, chart frame
 * WHAT:  The frame around a time-series plot: y tick labels, dashed gridlines and a few x labels, with
 *        the plot (SVG plus hover layers) rendered inside.
 * WHY:   Axis text is HTML positioned in percentages, so it stays crisp while the SVG stretches to any
 *        width. Five x labels show on wide screens and three on phones, so they never overlap.
 * WHERE: LineChart, StackedBars.
 */
export function ChartAxes({
  max,
  format,
  labels,
  xPercent,
  children,
}: {
  max: number;
  format: MetricFormat;
  labels: string[];
  xPercent: (index: number) => number;
  children: ReactNode;
}) {
  const ticks = axisTicks(max, tickCount(max));
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
      <div className="relative w-12 text-right text-[10px] tabular-nums text-subtle" aria-hidden>
        {ticks.map((tick) => (
          <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: `${yAt(tick, max)}%` }}>
            {formatMetric(tick, format)}
          </span>
        ))}
      </div>
      <div className="relative h-44 sm:h-56">
        {ticks.map((tick) => (
          <div key={tick} className="absolute inset-x-0 border-t border-dashed border-border" style={{ top: `${yAt(tick, max)}%` }} aria-hidden />
        ))}
        {children}
      </div>
      <div />
      <div className="relative mt-2 h-4 text-[10px] text-subtle" aria-hidden>
        {pickLabelIndexes(labels.length).map((index, position, all) => (
          <span
            key={index}
            className={cn(
              "absolute whitespace-nowrap",
              position % 2 === 1 && "hidden sm:inline",
              position === 0 ? "translate-x-0" : position === all.length - 1 ? "-translate-x-full" : "-translate-x-1/2",
            )}
            style={{ left: `${xPercent(index)}%` }}
          >
            {labels[index]}
          </span>
        ))}
      </div>
    </div>
  );
}

function pickLabelIndexes(length: number): number[] {
  if (length <= X_LABELS) return Array.from({ length }, (_, index) => index);
  const step = (length - 1) / (X_LABELS - 1);
  return Array.from({ length: X_LABELS }, (_, position) => Math.round(position * step));
}
