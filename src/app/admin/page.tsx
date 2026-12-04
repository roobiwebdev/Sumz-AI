import type { Metadata } from "next";
import { ActivityPanel } from "@/components/admin/activity-panel";
import { buildActivityMetrics } from "@/components/admin/activity-metrics";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { KpiGrid } from "@/components/admin/kpi-grid";
import { RangeSwitcher } from "@/components/admin/range-switcher";
import { RefreshButton } from "@/components/admin/refresh-button";
import { ApiUsagePanel, DomainsPanel, FailuresPanel, QueuePanel, WebhookPanel } from "@/components/admin/reliability-panels";
import { bucketLabels, bucketName, ChannelPanel, LatencyPanel, SpendPanel } from "@/components/admin/traffic-panels";
import { parseAdminRange, RANGE_SPECS, type AdminRange } from "@/lib/admin-range";
import { formatDateTime } from "@/lib/metric-format";
import { getActivitySeries, getDashboard, metricsWindow } from "@/server/admin/metrics";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverviewPage({ searchParams }: { searchParams: Promise<{ range?: string | string[] }> }) {
  const range = parseAdminRange((await searchParams).range);
  const [dashboard, previousActivity] = await Promise.all([getDashboard(range), getPreviousActivity(range)]);
  const { window, activity } = dashboard;
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Overview"
        description={`${RANGE_SPECS[range].label} · updated ${formatDateTime(window.to)}`}
        actions={
          <>
            <RangeSwitcher current={range} />
            <RefreshButton />
          </>
        }
      />
      <KpiGrid kpis={dashboard.kpis} rangeLabel={range} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ActivityPanel
          labels={bucketLabels({ window, activity })}
          metrics={buildActivityMetrics({ current: activity, previous: previousActivity, kpis: dashboard.kpis })}
          bucketLabel={bucketName(window)}
        />
        <ChannelPanel channels={dashboard.channels} />
        <SpendPanel window={window} activity={activity} spend={dashboard.spend} />
        <LatencyPanel latency={dashboard.latency} />
        <FailuresPanel failures={dashboard.failures} />
        <DomainsPanel domains={dashboard.domains} />
        <ApiUsagePanel api={dashboard.api} window={window} />
        <WebhookPanel webhooks={dashboard.webhooks} />
        <QueuePanel queue={dashboard.queue} window={window} />
      </div>
    </div>
  );
}

/* The same activity query over the equally long span just before this one, for the comparison line. */
function getPreviousActivity(range: AdminRange) {
  const current = metricsWindow(range);
  return getActivitySeries({ ...current, from: current.previousFrom, to: current.from });
}
