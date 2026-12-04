import { formatAge, formatDateTime, formatMetric } from "@/lib/metric-format";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import type { AdminDashboard, ApiKeyUsage, JobFailure, JobKindHealth } from "@/server/admin/metrics";
import { BarList } from "./charts/bar-list";
import { DataTable, type Column } from "./data-table";
import { DomainHealthTable } from "./domain-health";
import { Panel, PanelEmpty } from "./panel";

const STALE_QUEUE_MS = 5 * 60_000;
const ERROR_PREVIEW_LENGTH = 160;

/**
 * SOURCE OF TRUTH KEYWORDS: FailuresPanel, failure reasons, error codes breakdown
 * WHAT:  The most common error codes across every operation in the range.
 * WHERE: src/app/admin/page.tsx.
 */
export function FailuresPanel({ failures }: Pick<AdminDashboard, "failures">) {
  const total = failures.reduce((sum, failure) => sum + failure.count, 0);
  return (
    <Panel title="Failure reasons" description={`${formatMetric(total, "count")} errors across all operations`}>
      {failures.length === 0 ? (
        <PanelEmpty>No errors in this range.</PanelEmpty>
      ) : (
        <BarList
          label="Errors by code"
          format="count"
          tone="danger"
          items={failures.map((failure) => ({
            key: failure.code,
            label: failure.code,
            value: failure.count,
            hint: formatMetric(failure.count / total, "percent"),
          }))}
        />
      )}
    </Panel>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: DomainsPanel, failing and slowest domains panel
 * WHERE: src/app/admin/page.tsx.
 */
export function DomainsPanel({ domains }: Pick<AdminDashboard, "domains">) {
  return (
    <Panel title="Domains" description="Summaries per site, ranked by failures or p95 latency" className="lg:col-span-2">
      <DomainHealthTable failing={domains.failing} slowest={domains.slowest} />
    </Panel>
  );
}

function apiKeyColumns(now: number): Column<ApiKeyUsage>[] {
  return [
    {
      key: "key",
      header: "Key",
      cell: (row) => (
        <span className="flex flex-col">
          <span className="font-medium whitespace-nowrap">{row.name ?? "Deleted key"}</span>
          <span className="font-mono text-[11px] text-muted">{row.start ? `${row.start}…` : row.apiKeyId.slice(0, 10)}</span>
        </span>
      ),
    },
    { key: "owner", header: "Owner", className: "max-w-44 truncate text-muted", cell: (row) => row.ownerEmail ?? "—" },
    { key: "requests", header: "Requests", align: "right", cell: (row) => formatMetric(row.requests, "count") },
    {
      key: "errors",
      header: "Error rate",
      align: "right",
      cell: (row) => <span className={cn(row.errors > 0 && "text-danger")}>{formatMetric(row.errors / row.requests, "percent")}</span>,
    },
    { key: "last", header: "Last used", align: "right", cell: (row) => `${formatAge(row.lastAt.getTime(), now)} ago` },
  ];
}

/**
 * SOURCE OF TRUTH KEYWORDS: ApiUsagePanel, API usage per key, top API keys, API error rate
 * WHERE: src/app/admin/page.tsx.
 */
export function ApiUsagePanel({ api, window }: Pick<AdminDashboard, "api" | "window">) {
  const { totals, topKeys } = api;
  const errorRate = totals.requests > 0 ? totals.errors / totals.requests : null;
  return (
    <Panel
      title="API usage"
      description={`${formatMetric(totals.requests, "count")} requests from ${formatMetric(totals.keys, "count")} keys · ${formatMetric(errorRate, "percent")} errors`}
      className="lg:col-span-2"
    >
      {topKeys.length === 0 ? (
        <PanelEmpty>No API requests in this range.</PanelEmpty>
      ) : (
        <DataTable caption="Top API keys" columns={apiKeyColumns(window.to.getTime())} rows={topKeys} rowKey={(row) => row.apiKeyId} />
      )}
    </Panel>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: WebhookPanel, webhook delivery success rate, failed deliveries
 * WHERE: src/app/admin/page.tsx.
 */
export function WebhookPanel({ webhooks }: Pick<AdminDashboard, "webhooks">) {
  const attempts = webhooks.delivered + webhooks.failed;
  const rate = webhooks.successRate;
  return (
    <Panel title="Webhook deliveries" description="Delivery attempts in this range">
      {attempts === 0 ? (
        <PanelEmpty>No webhook deliveries in this range.</PanelEmpty>
      ) : (
        <div className="space-y-4">
          <p className="font-display text-5xl font-bold tracking-tight tabular-nums">
            <span className={cn(rate !== null && rate < 0.95 ? "text-danger" : "text-gradient-brand")}>{formatMetric(rate, "percent")}</span>
            <span className="ml-2 align-middle text-sm font-normal text-muted">delivered</span>
          </p>
          <div className="flex h-2.5 gap-1 overflow-hidden rounded-full" aria-hidden>
            <div className="rounded-full bg-success" style={{ width: `${(webhooks.delivered / attempts) * 100}%` }} />
            <div className="rounded-full bg-danger" style={{ width: `${(webhooks.failed / attempts) * 100}%` }} />
          </div>
          <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-border bg-foreground/[0.025] p-4 text-sm">
            <div>
              <dt className="text-xs text-muted">Delivered</dt>
              <dd className="tabular-nums">{formatMetric(webhooks.delivered, "count")}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Failed</dt>
              <dd className="tabular-nums">{formatMetric(webhooks.failed, "count")}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-muted">Most common failure</dt>
              <dd className="font-mono text-xs">{webhooks.topError ?? "—"}</dd>
            </div>
          </dl>
        </div>
      )}
    </Panel>
  );
}

function jobColumns(now: number): Column<JobKindHealth>[] {
  return [
    { key: "kind", header: "Kind", className: "font-mono text-xs", cell: (row) => row.kind },
    { key: "queued", header: "Queued", align: "right", cell: (row) => formatMetric(row.queued, "count") },
    { key: "running", header: "Running", align: "right", cell: (row) => formatMetric(row.running, "count") },
    {
      key: "failed",
      header: "Failed",
      align: "right",
      cell: (row) => <span className={cn(row.failed > 0 && "text-danger")}>{formatMetric(row.failed, "count")}</span>,
    },
    { key: "done", header: "Done (range)", align: "right", cell: (row) => formatMetric(row.doneInWindow, "count") },
    { key: "oldest", header: "Oldest ready", align: "right", cell: (row) => (row.oldestReadyAt ? formatAge(row.oldestReadyAt.getTime(), now) : "—") },
  ];
}

/**
 * SOURCE OF TRUTH KEYWORDS: QueuePanel, job queue health, queue depth by kind, oldest queued, recent job failures
 * WHAT:  Live queue depth per kind, a warning when ready jobs have waited too long, and the latest
 *        job errors.
 * WHERE: src/app/admin/page.tsx.
 */
export function QueuePanel({ queue, window }: Pick<AdminDashboard, "queue" | "window">) {
  const now = window.to.getTime();
  const waitMs = queue.oldestReadyAt ? now - queue.oldestReadyAt.getTime() : 0;
  const stale = waitMs > STALE_QUEUE_MS;
  return (
    <Panel
      title="Job queue"
      description="Live, not limited to the range"
      className="lg:col-span-3"
      action={
        <Badge tone={stale ? "danger" : "success"}>
          <span className={cn("size-1.5 rounded-full", stale ? "bg-danger" : "bg-success")} aria-hidden />
          {queue.oldestReadyAt ? `Oldest ready job waiting ${formatAge(queue.oldestReadyAt.getTime(), now)}` : "Nothing waiting"}
        </Badge>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {queue.kinds.length === 0 ? (
          <PanelEmpty>No jobs yet.</PanelEmpty>
        ) : (
          <DataTable caption="Jobs by kind" columns={jobColumns(now)} rows={queue.kinds} rowKey={(row) => row.kind} />
        )}
        <RecentJobFailures failures={queue.recentFailures} />
      </div>
    </Panel>
  );
}

function RecentJobFailures({ failures }: { failures: JobFailure[] }) {
  if (failures.length === 0) return <PanelEmpty>No job errors recorded.</PanelEmpty>;
  return (
    <ul aria-label="Recent job errors" className="min-w-0 space-y-2">
      {failures.map((failure) => (
        <li key={failure.id} className="rounded-2xl border border-border bg-foreground/[0.025] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono text-foreground">{failure.kind}</span>
            <Badge tone={failure.status === "failed" ? "danger" : "brand"}>
              {failure.status === "failed" ? "failed" : "retrying"} · attempt {failure.attempts}/{failure.maxAttempts}
            </Badge>
          </div>
          <p className="mt-1.5 line-clamp-2 font-mono text-[11px] break-all text-muted">{failure.lastError.slice(0, ERROR_PREVIEW_LENGTH)}</p>
          <p className="mt-1 text-[11px] text-muted">{formatDateTime(failure.at)}</p>
        </li>
      ))}
    </ul>
  );
}
