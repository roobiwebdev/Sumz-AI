"use client";

import { formatMetric, type MetricFormat } from "@/lib/metric-format";
import { cn } from "@/lib/cn";
import { ChartAxes } from "./chart-axes";
import { ChartDataTable } from "./chart-data-table";
import { ChartLegend } from "./chart-legend";
import { ChartTooltip } from "./chart-tooltip";
import { niceMax, PLOT_SIZE } from "./scale";
import { stackedMax, type ChartSeries } from "./series";
import { CHART_TONES } from "./tones";
import { useHoverIndex } from "./use-hover-index";

const BAR_GAP_RATIO = 0.28;

/**
 * SOURCE OF TRUTH KEYWORDS: StackedBars, stacked bar chart, spend by op, stacked columns, hover tooltip, accessible SVG chart
 * WHAT:  A responsive stacked column chart: one column per bucket, one colored segment per series, with
 *        a tooltip that lists every segment and the column total.
 * WHY:   Shows how a total (spend) splits across categories over time without a chart library.
 * WHERE: Spend panel on /admin.
 */
export function StackedBars({ title, labels, series, format }: { title: string; labels: string[]; series: ChartSeries[]; format: MetricFormat }) {
  const max = niceMax(stackedMax(series));
  const count = labels.length;
  const band = count > 0 ? PLOT_SIZE / count : PLOT_SIZE;
  const { index, handlers } = useHoverIndex(count, "band");
  const totals = labels.map((_, position) => series.reduce((total, entry) => total + (entry.values[position] ?? 0), 0));
  const grandTotal = totals.reduce((total, value) => total + value, 0);
  const center = (position: number) => (position + 0.5) * band;

  return (
    <figure className="relative space-y-3">
      <ChartLegend items={series} />
      <ChartAxes max={max} format={format} labels={labels} xPercent={center}>
        <div
          role="img"
          aria-label={`${title}. Total ${formatMetric(grandTotal, format)}. Use the left and right arrow keys to read each column.`}
          tabIndex={0}
          className="absolute inset-0 touch-pan-y rounded-md focus-visible:outline-offset-4"
          {...handlers}
        >
          <svg viewBox={`0 0 ${PLOT_SIZE} ${PLOT_SIZE}`} preserveAspectRatio="none" className="size-full" aria-hidden>
            {labels.map((label, position) => (
              <g key={label} className={cn("transition-opacity", index !== null && index !== position && "opacity-40")}>
                {segments(series, position, max).map((segment) => (
                  <rect
                    key={segment.key}
                    x={position * band + (band * BAR_GAP_RATIO) / 2}
                    width={band * (1 - BAR_GAP_RATIO)}
                    y={segment.y}
                    height={segment.height}
                    className={CHART_TONES[segment.tone].fill}
                  />
                ))}
              </g>
            ))}
          </svg>
          {index !== null ? (
            <ChartTooltip
              label={labels[index] ?? ""}
              series={series}
              index={index}
              leftPercent={center(index)}
              format={format}
              total={totals[index]}
            />
          ) : null}
        </div>
      </ChartAxes>
      <ChartDataTable caption={title} labels={labels} series={series} format={format} />
    </figure>
  );
}

function segments(series: ChartSeries[], position: number, max: number) {
  let top = PLOT_SIZE;
  return series.map((entry) => {
    const height = ((entry.values[position] ?? 0) / max) * PLOT_SIZE;
    top -= height;
    return { key: entry.key, tone: entry.tone, y: top, height };
  });
}
