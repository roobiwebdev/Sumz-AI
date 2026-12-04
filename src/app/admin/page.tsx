import type { Metadata } from "next";
import { KpiGrid } from "@/components/admin/kpi-grid";
import { RangeSwitcher } from "@/components/admin/range-switcher";
import { ApiUsagePanel, DomainsPanel, FailuresPanel, QueuePanel, WebhookPanel } from "@/components/admin/reliability-panels";
import { ActivityPanel, ChannelPanel, LatencyPanel, SpendPanel } from "@/components/admin/traffic-panels";
import { parseAdminRange, RANGE_SPECS } from "@/lib/admin-range";
import { formatDateTime } from "@/lib/metric-format";
import { getDashboard } from "@/server/admin/metrics";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverviewPage({ searchParams }: { searchParams: Promise<{ range?: string | string[] }> }) {
  const range = parseAdminRange((await searchParams).range);
  const dashboard = await getDashboard(range);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Overview</h1>
          <p className="mt-1 text-sm text-muted">
            {RANGE_SPECS[range].label} · updated {formatDateTime(dashboard.window.to)} · deltas compare with the previous {range}
          </p>
        </div>
        <RangeSwitcher current={range} />
      </div>
      <KpiGrid kpis={dashboard.kpis} activity={dashboard.activity} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ActivityPanel window={dashboard.window} activity={dashboard.activity} />
        <ChannelPanel channels={dashboard.channels} />
        <SpendPanel window={dashboard.window} activity={dashboard.activity} spend={dashboard.spend} />
        <LatencyPanel latency={dashboard.latency} />
        <FailuresPanel failures={dashboard.failures} />
        <DomainsPanel domains={dashboard.domains} />
        <ApiUsagePanel api={dashboard.api} window={dashboard.window} />
        <WebhookPanel webhooks={dashboard.webhooks} />
        <QueuePanel queue={dashboard.queue} window={dashboard.window} />
      </div>
    </div>
  );
}
