import type { ActivityPoint, AdminDashboard } from "@/server/admin/metrics";
import type { PeriodSeries } from "./charts/area-chart";

export type ActivityMetricKey = "summaries" | "errors" | "spendMicros" | "activeUsers";

export type ActivityMetric = PeriodSeries & { key: ActivityMetricKey; total: number | null; previousTotal: number | null };

type Kpis = AdminDashboard["kpis"];

const METRICS: Array<Omit<ActivityMetric, "current" | "previous" | "total" | "previousTotal">> = [
  { key: "summaries", label: "Summaries", unit: "summaries", format: "count" },
  { key: "errors", label: "Errors", unit: "failed", format: "count" },
  { key: "spendMicros", label: "Spend", unit: "spent", format: "usd" },
  { key: "activeUsers", label: "Active users", unit: "users", format: "count" },
];

/**
 * SOURCE OF TRUTH KEYWORDS: buildActivityMetrics, current vs previous series, activity metrics, period alignment, chart metric options
 * WHAT:  Turns this period's and the previous period's activity buckets into one series per metric,
 *        with the previous period aligned bucket by bucket from the start, plus each metric's headline total.
 * WHY:   The chart switches metrics in the browser, so the server sends every metric once as plain arrays.
 *        Both periods can differ by one partial bucket, so the previous one is padded or trimmed to fit.
 *        Totals come from the KPIs where one exists: summing buckets would count an active user once per
 *        bucket and include the partial bucket before the window.
 * WHERE: src/app/admin/page.tsx → ActivityPanel.
 */
export function buildActivityMetrics({ current, previous, kpis }: { current: ActivityPoint[]; previous: ActivityPoint[]; kpis: Kpis }): ActivityMetric[] {
  return METRICS.map((metric) => {
    const currentValues = current.map((point) => point[metric.key]);
    const previousValues = current.map((_, index) => previous[index]?.[metric.key] ?? 0);
    const totals = metric.key === "errors" ? { total: sum(currentValues), previousTotal: sum(previousValues) } : kpiTotals(kpis, metric.key);
    return { ...metric, current: currentValues, previous: previousValues, ...totals };
  });
}

function kpiTotals(kpis: Kpis, key: Exclude<ActivityMetricKey, "errors">) {
  return { total: kpis.current[key], previousTotal: kpis.previous[key] };
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
