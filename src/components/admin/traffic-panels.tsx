import { usageChannel, usageOp } from "@/db/schema";
import { formatBucket, formatMetric } from "@/lib/metric-format";
import type { AdminDashboard } from "@/server/admin/metrics";
import { LATENCY_STAGES } from "@/server/admin/metrics";
import { BarList } from "./charts/bar-list";
import { Donut } from "./charts/donut";
import { LineChart } from "./charts/line-chart";
import { StackedBars } from "./charts/stacked-bars";
import { CHANNEL_DISPLAY, OP_DISPLAY, STAGE_LABELS } from "./labels";
import { Panel, PanelEmpty } from "./panel";

type Props = Pick<AdminDashboard, "window" | "activity" | "spend" | "channels" | "latency">;

function bucketLabels({ window, activity }: Pick<Props, "window" | "activity">): string[] {
  return activity.map((point) => formatBucket(point.bucket, window.unit));
}

/**
 * SOURCE OF TRUTH KEYWORDS: ActivityPanel, summaries and errors over time, activity chart
 * WHAT:  Summaries and summarize errors per bucket as a line chart.
 * WHERE: src/app/admin/page.tsx.
 */
export function ActivityPanel({ window, activity }: Pick<Props, "window" | "activity">) {
  const bucket = window.bucketHours === 1 ? "hour" : window.unit === "day" ? "day" : `${window.bucketHours} hours`;
  return (
    <Panel title="Activity" description={`Summaries and failed summaries per ${bucket}`} className="lg:col-span-2">
      <LineChart
        title="Summaries and errors over time"
        labels={bucketLabels({ window, activity })}
        format="count"
        series={[
          { key: "summaries", label: "Summaries", tone: "brand", values: activity.map((point) => point.summaries) },
          { key: "errors", label: "Errors", tone: "danger", values: activity.map((point) => point.errors) },
        ]}
      />
    </Panel>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: ChannelPanel, channel mix donut, web api extension import share
 * WHAT:  Successful summaries split by channel.
 * WHERE: src/app/admin/page.tsx.
 */
export function ChannelPanel({ channels }: Pick<Props, "channels">) {
  const slices = usageChannel.enumValues
    .map((channel) => ({ key: channel, ...CHANNEL_DISPLAY[channel], value: channels.find((row) => row.channel === channel)?.count ?? 0 }))
    .filter((slice) => slice.value > 0 || slice.key !== "system");
  return (
    <Panel title="Channel mix" description="Where successful summaries came from">
      <Donut title="Summaries by channel" slices={slices} format="count" centerLabel="summaries" />
    </Panel>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: SpendPanel, spend by op chart, OpenAI cost over time
 * WHAT:  Spend per bucket stacked by ledger op; ops with no spend in the range are left out.
 * WHERE: src/app/admin/page.tsx.
 */
export function SpendPanel({ window, activity, spend }: Pick<Props, "window" | "activity" | "spend">) {
  const series = usageOp.enumValues
    .map((op) => ({ key: op, ...OP_DISPLAY[op], values: spend.byOp[op] }))
    .filter((entry) => entry.values.some((value) => value > 0));
  return (
    <Panel title="Spend by operation" description="Model cost per bucket, from the usage ledger" className="lg:col-span-2">
      {series.length === 0 ? (
        <PanelEmpty>No model spend in this range.</PanelEmpty>
      ) : (
        <StackedBars title="Spend by operation over time" labels={bucketLabels({ window, activity })} series={series} format="usd" />
      )}
    </Panel>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: LatencyPanel, stage latency, fetch extract llm total, p50 p95 bars
 * WHAT:  Median (solid) and p95 (faint) time per summarize stage.
 * WHERE: src/app/admin/page.tsx.
 */
export function LatencyPanel({ latency }: Pick<Props, "latency">) {
  const hasData = latency.some((stage) => stage.p50 !== null);
  return (
    <Panel title="Latency by stage" description="Successful summaries · solid p50, faint p95">
      {hasData ? (
        <BarList
          label="Latency per stage"
          format="ms"
          tone="accent"
          secondaryTone="accent"
          items={LATENCY_STAGES.map((stage) => {
            const row = latency.find((entry) => entry.stage === stage);
            return {
              key: stage,
              label: STAGE_LABELS[stage],
              value: row?.p50 ?? null,
              secondary: row?.p95 ?? null,
              hint: row?.p95 != null ? `p95 ${formatMetric(row.p95, "ms")}` : undefined,
            };
          })}
        />
      ) : (
        <PanelEmpty>No successful summaries in this range.</PanelEmpty>
      )}
    </Panel>
  );
}
