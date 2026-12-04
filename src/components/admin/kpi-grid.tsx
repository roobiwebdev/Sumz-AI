import type { AdminDashboard } from "@/server/admin/metrics";
import { KpiCard } from "./kpi-card";

/**
 * SOURCE OF TRUTH KEYWORDS: KpiGrid, headline metrics, KPI row, summaries success spend latency signups
 * WHAT:  The eight headline numbers of the dashboard, each against the previous period.
 * WHERE: src/app/admin/page.tsx.
 */
export function KpiGrid({ kpis, activity }: Pick<AdminDashboard, "kpis" | "activity">) {
  const { current, previous } = kpis;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard
        label="Summaries"
        value={current.summaries}
        previous={previous.summaries}
        format="count"
        trend={activity.map((point) => point.summaries)}
      />
      <KpiCard label="Success rate" value={current.successRate} previous={previous.successRate} format="percent" tone="success" />
      <KpiCard
        label="Active users"
        value={current.activeUsers}
        previous={previous.activeUsers}
        format="count"
        tone="accent"
        trend={activity.map((point) => point.activeUsers)}
      />
      <KpiCard label="New signups" value={current.newSignups} previous={previous.newSignups} format="count" tone="accentSoft" />
      <KpiCard
        label="Total spend"
        value={current.spendMicros}
        previous={previous.spendMicros}
        format="usd"
        betterWhen="down"
        tone="brandStrong"
        trend={activity.map((point) => point.spendMicros)}
      />
      <KpiCard
        label="Cost per summary"
        value={current.costPerSummaryMicros}
        previous={previous.costPerSummaryMicros}
        format="usd"
        betterWhen="down"
      />
      <KpiCard label="p50 latency" value={current.p50Ms} previous={previous.p50Ms} format="ms" betterWhen="down" />
      <KpiCard label="p95 latency" value={current.p95Ms} previous={previous.p95Ms} format="ms" betterWhen="down" />
    </div>
  );
}
