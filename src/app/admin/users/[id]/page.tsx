import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AuditList } from "@/components/admin/audit-list";
import { ModerateUserButton } from "@/components/admin/ban-dialog";
import { BarList } from "@/components/admin/charts/bar-list";
import { DataTable, type Column } from "@/components/admin/data-table";
import { CHANNEL_DISPLAY, OP_DISPLAY } from "@/components/admin/labels";
import { Panel, PanelEmpty } from "@/components/admin/panel";
import { RoleBadge, UserStatusBadge } from "@/components/admin/user-status-badge";
import { formatAge, formatDate, formatDateTime, formatMetric } from "@/lib/metric-format";
import { cn } from "@/lib/cn";
import { moderationBlockedReason } from "@/server/admin/moderation-rules";
import { getAdminUserDetail, type AdminUserDetail } from "@/server/admin/users";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "User" };

type UsageRow = AdminUserDetail["recentEvents"][number];

const EVENT_COLUMNS: Column<UsageRow>[] = [
  { key: "at", header: "When", className: "text-muted", cell: (row) => formatDateTime(row.at) },
  { key: "op", header: "Operation", cell: (row) => OP_DISPLAY[row.op].label },
  { key: "channel", header: "Channel", className: "text-muted", cell: (row) => CHANNEL_DISPLAY[row.channel].label },
  {
    key: "status",
    header: "Result",
    cell: (row) => (
      <span className={cn(row.status === "error" ? "text-danger" : row.status === "ok" ? "text-success" : "text-muted")}>
        {row.status === "error" ? (row.errorCode ?? "error") : row.status}
      </span>
    ),
  },
  { key: "domain", header: "Domain", className: "max-w-40 truncate text-muted", cell: (row) => row.domain ?? "—" },
  { key: "time", header: "Time", align: "right", cell: (row) => formatMetric(row.totalMs, "ms") },
  { key: "cost", header: "Cost", align: "right", cell: (row) => formatMetric(row.costMicros, "usd") },
];

export default async function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireAdmin();
  const { id } = await params;
  const detail = await getAdminUserDetail(id);
  if (!detail) notFound();
  const { user } = detail;
  return (
    <div className="space-y-6">
      <Link href="/admin/users" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> All users
      </Link>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-bold tracking-tight break-words">{user.name}</h1>
          <p className="mt-1 text-sm break-all text-muted">{user.email}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <UserStatusBadge status={user.status} />
            <RoleBadge role={user.role} />
            <span className="rounded-full px-2 py-0.5 text-xs text-muted capitalize ring-1 ring-border">{user.plan} plan</span>
          </div>
          {user.status === "banned" ? (
            <p className="mt-3 text-sm text-danger">
              Banned{user.banReason ? `: “${user.banReason}”` : ""} ·{" "}
              {user.banExpires ? `until ${formatDateTime(user.banExpires)}` : "until unbanned"}
            </p>
          ) : null}
        </div>
        <ModerateUserButton
          size="md"
          target={{ id: user.id, email: user.email, banned: user.status === "banned" }}
          blockedReason={moderationBlockedReason(actor, user)}
        />
      </header>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Joined" value={formatDate(user.createdAt)} />
        <Stat label="Last active" value={user.lastActiveAt ? `${formatAge(user.lastActiveAt.getTime())} ago` : "—"} />
        <Stat label="Summaries" value={formatMetric(user.summaries, "count")} />
        <Stat label="Spend 30d" value={formatMetric(user.spend30dMicros, "usd")} />
        <Stat label="API keys" value={formatMetric(detail.apiKeys, "count")} />
      </dl>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel title="Summaries by source">
          {detail.bySource.length === 0 ? (
            <PanelEmpty>No summaries yet.</PanelEmpty>
          ) : (
            <BarList
              label="Summaries by source"
              format="count"
              tone="brand"
              items={detail.bySource.map((row) => ({ key: row.source, label: CHANNEL_DISPLAY[row.source].label, value: row.count }))}
            />
          )}
        </Panel>
        <Panel title="Moderation history" className="lg:col-span-2">
          <AuditList entries={detail.banHistory} emptyText="No admin actions on this account." />
        </Panel>
      </div>
      <Panel title="Recent usage" description="Latest ledger events for this account">
        {detail.recentEvents.length === 0 ? (
          <PanelEmpty>No usage recorded.</PanelEmpty>
        ) : (
          <DataTable caption="Recent usage events" columns={EVENT_COLUMNS} rows={detail.recentEvents} rowKey={(row) => row.id} />
        )}
      </Panel>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-surface/80 p-4">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 truncate font-display text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
