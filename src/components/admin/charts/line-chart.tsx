"use client";

import { formatMetric, type MetricFormat } from "@/lib/metric-format";
import { cn } from "@/lib/cn";
import { ChartAxes } from "./chart-axes";
import { ChartDataTable } from "./chart-data-table";
import { ChartLegend } from "./chart-legend";
import { ChartTooltip } from "./chart-tooltip";
import { areaPath, linePath, niceMax, PLOT_SIZE, xAt, yAt } from "./scale";
import { seriesMax, type ChartSeries } from "./series";
import { CHART_TONES } from "./tones";
import { useHoverIndex } from "./use-hover-index";

/**
 * SOURCE OF TRUTH KEYWORDS: LineChart, area chart, time series chart, hover tooltip, crosshair, accessible SVG chart
 * WHAT:  A responsive multi-series line chart with a soft area under the first series, a crosshair and
 *        tooltip on hover or arrow keys, a legend and a hidden data table.
 * WHY:   Hand-rolled SVG keeps the bundle small and on-brand; no chart library needed for a few lines.
 * WHERE: Activity panel on /admin.
 */
export function LineChart({ title, labels, series, format }: { title: string; labels: string[]; series: ChartSeries[]; format: MetricFormat }) {
  const max = niceMax(seriesMax(series));
  const { index, handlers } = useHoverIndex(labels.length, "point");
  const summary = series.map((entry) => `${entry.label} total ${formatMetric(sum(entry.values), format)}`).join(", ");
  const activeLeft = index === null ? 0 : xAt(index, labels.length);

  return (
    <figure className="relative space-y-3">
      <ChartLegend items={series} />
      <ChartAxes max={max} format={format} labels={labels} xPercent={(position) => xAt(position, labels.length)}>
        <div
          role="img"
          aria-label={`${title}. ${summary}. Use the left and right arrow keys to read each point.`}
          tabIndex={0}
          className="absolute inset-0 touch-pan-y rounded-md focus-visible:outline-offset-4"
          {...handlers}
        >
          <svg viewBox={`0 0 ${PLOT_SIZE} ${PLOT_SIZE}`} preserveAspectRatio="none" className="size-full overflow-visible" aria-hidden>
            {series[0] ? <path d={areaPath(series[0].values, max)} className={CHART_TONES[series[0].tone].area} /> : null}
            {series.map((entry) => (
              <path
                key={entry.key}
                d={linePath(entry.values, max)}
                fill="none"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className={CHART_TONES[entry.tone].stroke}
              />
            ))}
          </svg>
          {index !== null ? (
            <>
              <div className="absolute inset-y-0 w-px bg-border-strong" style={{ left: `${activeLeft}%` }} aria-hidden />
              {series.map((entry) => (
                <span
                  key={entry.key}
                  aria-hidden
                  className={cn(
                    "absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-background",
                    CHART_TONES[entry.tone].swatch,
                  )}
                  style={{ left: `${activeLeft}%`, top: `${yAt(entry.values[index] ?? 0, max)}%` }}
                />
              ))}
              <ChartTooltip label={labels[index] ?? ""} series={series} index={index} leftPercent={activeLeft} format={format} />
            </>
          ) : null}
        </div>
      </ChartAxes>
      <ChartDataTable caption={title} labels={labels} series={series} format={format} />
    </figure>
  );
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
