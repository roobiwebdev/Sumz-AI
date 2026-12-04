import type { Metadata } from "next";
import { ArrowLeft, CalendarDays, Clock, FileText, KeyRound, Wallet, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AuditList } from "@/components/admin/audit-list";
import { ModerateUserButton } from "@/components/admin/ban-dialog";
import { BarList } from "@/components/admin/charts/bar-list";
import { DataTable, type Column } from "@/components/admin/data-table";
import { CHANNEL_DISPLAY, OP_DISPLAY } from "@/components/admin/labels";
import { Panel, PanelEmpty } from "@/components/admin/panel";
import { UserAvatar } from "@/components/admin/user-identity";
import { PlanBadge, RoleBadge, UserStatusBadge } from "@/components/admin/user-status-badge";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatAge, formatDate, formatDateTime, formatMetric } from "@/lib/metric-format";
import { moderationBlockedReason } from "@/server/admin/moderation-rules";
import { getAdminUserDetail, type AdminUserDetail } from "@/server/admin/users";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "User" };

type UsageRow = AdminUserDetail["recentEvents"][number];

const EVENT_COLUMNS: Column<UsageRow>[] = [
  { key: "at", header: "When", className: "whitespace-nowrap text-muted", cell: (row) => formatDateTime(row.at) },
  { key: "op", header: "Operation", className: "whitespace-nowrap", cell: (row) => OP_DISPLAY[row.op].label },
  { key: "channel", header: "Channel", className: "whitespace-nowrap text-muted", cell: (row) => CHANNEL_DISPLAY[row.channel].label },
  { key: "status", header: "Result", cell: (row) => <ResultBadge row={row} /> },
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
      <AdminPageHeader
        title={<span className="break-words">{user.name}</span>}
        description={
          <Link href="/admin/users" className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden />
            All users
          </Link>
        }
      />
      <Card tone="glow" className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          <UserAvatar id={user.id} name={user.name} size="lg" />
          <div className="min-w-0">
            <p className="font-display text-lg font-bold tracking-tight break-all">{user.email}</p>
            <p className="mt-0.5 text-xs text-muted">
              Account <span className="font-mono">{user.id}</span>
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <UserStatusBadge status={user.status} />
              <RoleBadge role={user.role} />
              <PlanBadge plan={user.plan} />
            </div>
          </div>
        </div>
        <ModerateUserButton
          size="md"
          target={{ id: user.id, email: user.email, banned: user.status === "banned" }}
          blockedReason={moderationBlockedReason(actor, user)}
        />
      </Card>
      {user.status === "banned" ? (
        <p role="status" className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          Banned{user.banReason ? `: “${user.banReason}”` : ""} · {user.banExpires ? `until ${formatDateTime(user.banExpires)}` : "until unbanned"}
        </p>
      ) : null}
      <Card>
        <dl className="grid grid-cols-2 divide-border sm:grid-cols-3 lg:grid-cols-5 lg:divide-x">
          <Stat icon={CalendarDays} label="Joined" value={formatDate(user.createdAt)} />
          <Stat icon={Clock} label="Last active" value={user.lastActiveAt ? `${formatAge(user.lastActiveAt.getTime())} ago` : "—"} />
          <Stat icon={FileText} label="Summaries" value={formatMetric(user.summaries, "count")} />
          <Stat icon={Wallet} label="Spend 30d" value={formatMetric(user.spend30dMicros, "usd")} />
          <Stat icon={KeyRound} label="API keys" value={formatMetric(detail.apiKeys, "count")} />
        </dl>
      </Card>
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

function Stat({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3 px-5 py-4">
      <span className="hidden size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-raised text-muted sm:inline-flex">
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-muted">{label}</dt>
        <dd className="mt-0.5 truncate font-display text-lg font-bold tracking-tight tabular-nums">{value}</dd>
      </div>
    </div>
  );
}

function ResultBadge({ row }: { row: UsageRow }) {
  if (row.status === "error") return <Badge tone="danger">{row.errorCode ?? "error"}</Badge>;
  if (row.status === "ok") return <Badge tone="success">ok</Badge>;
  return <Badge>{row.status}</Badge>;
}
