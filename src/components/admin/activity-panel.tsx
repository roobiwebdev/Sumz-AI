"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { formatMetric } from "@/lib/metric-format";
import type { ActivityMetric, ActivityMetricKey } from "./activity-metrics";
import { AreaChart } from "./charts/area-chart";
import { ChartLegend } from "./charts/chart-legend";
import { kpiDelta } from "./kpi-delta";
import { Panel } from "./panel";
import { SegmentedTabs } from "./segmented-tabs";

const LEGEND = [
  { key: "current", label: "This period", tone: "brand" },
  { key: "previous", label: "Previous period", tone: "muted" },
] as const;

/**
 * SOURCE OF TRUTH KEYWORDS: ActivityPanel, activity chart, summaries errors spend users over time, metric switcher, period comparison
 * WHAT:  The dashboard's main chart card: pick a metric, see its total and change, and its curve against
 *        the previous period.
 * WHY:   One large chart with a switch keeps the page calm while still covering summaries, errors, spend
 *        and active users.
 * WHERE: src/app/admin/page.tsx.
 */
export function ActivityPanel({ labels, metrics, bucketLabel }: { labels: string[]; metrics: ActivityMetric[]; bucketLabel: string }) {
  const [selected, setSelected] = useState<ActivityMetricKey>("summaries");
  const metric = metrics.find((entry) => entry.key === selected) ?? metrics[0];
  if (!metric) return null;
  const delta = kpiDelta(metric.total, metric.previousTotal, metric.key === "summaries" || metric.key === "activeUsers" ? "up" : "down");
  return (
    <Panel
      title="Activity"
      description={`Per ${bucketLabel}, against the previous period`}
      className="lg:col-span-2"
      action={
        <SegmentedTabs label="Chart metric" options={metrics.map((entry) => ({ value: entry.key, label: entry.label }))} value={selected} onChange={setSelected} />
      }
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <p className="flex flex-wrap items-center gap-2.5">
          <span className="font-display text-3xl font-bold tracking-tight tabular-nums">{formatMetric(metric.total, metric.format)}</span>
          <span className="text-sm text-muted">{metric.unit}</span>
          {delta ? <Badge tone={delta.good ? "success" : "danger"}>{delta.value}</Badge> : null}
        </p>
        <ChartLegend items={[...LEGEND]} />
      </div>
      <AreaChart title={`${metric.label} over time`} labels={labels} series={metric} />
    </Panel>
  );
}
