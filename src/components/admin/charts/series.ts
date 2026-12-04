import type { ChartTone } from "./tones";

/**
 * SOURCE OF TRUTH KEYWORDS: ChartSeries, series values, chart data, seriesMax, stacked totals, x labels
 * WHAT:  The data shape every time-series chart takes: one value per x label per series.
 * WHY:   Server pages build plain serialisable arrays (labels pre-formatted) so client charts need no
 *        date logic and receive no functions.
 * WHERE: LineChart, StackedBars, ChartDataTable, src/app/admin/page.tsx.
 */
export type ChartSeries = { key: string; label: string; tone: ChartTone; values: number[] };

export function seriesMax(series: ChartSeries[]): number {
  return Math.max(0, ...series.flatMap((entry) => entry.values));
}

export function stackedMax(series: ChartSeries[]): number {
  const length = series[0]?.values.length ?? 0;
  const totals = Array.from({ length }, (_, index) => series.reduce((sum, entry) => sum + (entry.values[index] ?? 0), 0));
  return Math.max(0, ...totals);
}
