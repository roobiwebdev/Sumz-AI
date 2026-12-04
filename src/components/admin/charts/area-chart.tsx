"use client";

import { useId } from "react";
import { formatMetric, type MetricFormat } from "@/lib/metric-format";
import { AreaTooltip } from "./area-tooltip";
import { ChartAxes } from "./chart-axes";
import { ChartDataTable } from "./chart-data-table";
import { areaPath, linePath, niceMax, PLOT_SIZE, xAt, yAt } from "./scale";
import { useHoverIndex } from "./use-hover-index";

export type PeriodSeries = { label: string; unit: string; format: MetricFormat; current: number[]; previous: number[] };

/**
 * SOURCE OF TRUTH KEYWORDS: AreaChart, InsightX area chart, current vs previous period, gradient fill, dashed hover line, smooth curve
 * WHAT:  A smooth area chart of this period with the previous period as a faint line behind it, a dashed
 *        hover line with a dot and a tooltip card, driven by pointer or arrow keys.
 * WHY:   Comparing against the same span before it shows whether a bump is normal. Colors come from
 *        currentColor and token classes, so the gradient follows the theme.
 * WHERE: ActivityPanel on /admin.
 */
export function AreaChart({ title, labels, series }: { title: string; labels: string[]; series: PeriodSeries }) {
  const gradientId = `area-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const { current, previous, format } = series;
  const max = niceMax(Math.max(0, ...current, ...previous));
  const { index, handlers } = useHoverIndex(labels.length, "point");
  const activeLeft = index === null ? 0 : xAt(index, labels.length);
  const total = current.reduce((sum, value) => sum + value, 0);

  return (
    <figure className="relative">
      <ChartAxes max={max} format={format} labels={labels} xPercent={(position) => xAt(position, labels.length)}>
        <div
          role="img"
          aria-label={`${title}. ${formatMetric(total, format)} ${series.unit} this period. Use the left and right arrow keys to read each point.`}
          tabIndex={0}
          className="absolute inset-0 touch-pan-y rounded-md focus-visible:outline-offset-4"
          data-hover-chart
          {...handlers}
        >
          <svg viewBox={`0 0 ${PLOT_SIZE} ${PLOT_SIZE}`} preserveAspectRatio="none" className="size-full overflow-visible text-brand" aria-hidden>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="currentColor" stopOpacity="0.32" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={areaPath(current, max)} fill={`url(#${gradientId})`} />
            <path
              d={linePath(previous, max)}
              fill="none"
              strokeWidth={2}
              vectorEffect="non-scaling-stroke"
              className="stroke-muted opacity-45"
            />
            <path
              d={linePath(current, max)}
              fill="none"
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className="stroke-brand"
            />
          </svg>
          {index !== null ? (
            <>
              <div className="absolute inset-y-0 border-l border-dashed border-foreground/45" style={{ left: `${activeLeft}%` }} aria-hidden />
              <span
                aria-hidden
                className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-background ring-[3px] ring-brand"
                style={{ left: `${activeLeft}%`, top: `${yAt(current[index] ?? 0, max)}%` }}
              />
              <AreaTooltip label={labels[index] ?? ""} series={series} index={index} leftPercent={activeLeft} />
            </>
          ) : null}
        </div>
      </ChartAxes>
      <ChartDataTable
        caption={title}
        labels={labels}
        format={format}
        series={[
          { key: "current", label: `${series.label}, this period`, tone: "brand", values: current },
          { key: "previous", label: `${series.label}, previous period`, tone: "muted", values: previous },
        ]}
      />
    </figure>
  );
}
