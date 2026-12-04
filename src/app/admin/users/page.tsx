import type { Metadata } from "next";
import { Search } from "lucide-react";
import { ModerateUserButton } from "@/components/admin/ban-dialog";
import { DataTable, type Column } from "@/components/admin/data-table";
import { Pagination } from "@/components/admin/pagination";
import { Panel, PanelEmpty } from "@/components/admin/panel";
import { UserIdentity } from "@/components/admin/user-identity";
import { RoleBadge, UserStatusBadge } from "@/components/admin/user-status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parsePage, parseSearch } from "@/lib/admin-params";
import { formatAge, formatDate, formatMetric } from "@/lib/metric-format";
import { moderationBlockedReason } from "@/server/admin/moderation-rules";
import { listAdminUsers, USERS_PAGE_SIZE, type AdminUser } from "@/server/admin/users";
import { requireAdmin, type SessionUser } from "@/server/session";

export const metadata: Metadata = { title: "Users" };

type SearchParams = Promise<{ q?: string | string[]; page?: string | string[] }>;

export default async function AdminUsersPage({ searchParams }: { searchParams: SearchParams }) {
  const actor = await requireAdmin();
  const params = await searchParams;
  const search = parseSearch(params.q);
  const page = parsePage(params.page);
  const { users, total } = await listAdminUsers({ search, page });
  const pageCount = Math.max(1, Math.ceil(total / USERS_PAGE_SIZE));
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Users</h1>
        <p className="mt-1 text-sm text-muted">
          {formatMetric(total, "count")} {search ? `matching “${search}”` : "accounts"} · usage from the ledger, spend over the last 30 days
        </p>
      </div>
      <form role="search" action="/admin/users" className="flex max-w-xl gap-2">
        <label htmlFor="user-search" className="sr-only">
          Search users by email or name
        </label>
        <Input id="user-search" name="q" type="search" defaultValue={search} placeholder="Search by email or name" autoComplete="off" />
        <Button type="submit" variant="outline" className="shrink-0">
          <Search className="size-4" aria-hidden />
          Search
        </Button>
      </form>
      <Panel title="Accounts" description={`Newest first · ${USERS_PAGE_SIZE} per page`}>
        {users.length === 0 ? (
          <PanelEmpty>{search ? "No users match that search." : "No users yet."}</PanelEmpty>
        ) : (
          <DataTable caption="Users" columns={userColumns(actor)} rows={users} rowKey={(row) => row.id} />
        )}
      </Panel>
      <Pagination pathname="/admin/users" page={page} pageCount={pageCount} query={search ? { q: search } : {}} />
    </div>
  );
}

function userColumns(actor: SessionUser): Column<AdminUser>[] {
  return [
    { key: "user", header: "User", className: "max-w-64", cell: (row) => <UserIdentity id={row.id} name={row.name} email={row.email} /> },
    { key: "role", header: "Role", cell: (row) => <RoleBadge role={row.role} /> },
    { key: "plan", header: "Plan", className: "capitalize text-muted", cell: (row) => row.plan },
    { key: "joined", header: "Joined", className: "text-muted", cell: (row) => formatDate(row.createdAt) },
    { key: "summaries", header: "Summaries", align: "right", cell: (row) => formatMetric(row.summaries, "count") },
    {
      key: "active",
      header: "Last active",
      align: "right",
      cell: (row) => (row.lastActiveAt ? `${formatAge(row.lastActiveAt.getTime())} ago` : "—"),
    },
    { key: "today", header: "Today", align: "right", cell: (row) => formatMetric(row.usedToday, "count") },
    { key: "spend", header: "Spend 30d", align: "right", cell: (row) => formatMetric(row.spend30dMicros, "usd") },
    { key: "status", header: "Status", cell: (row) => <UserStatusBadge status={row.status} /> },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      cell: (row) => (
        <ModerateUserButton
          target={{ id: row.id, email: row.email, banned: row.status === "banned" }}
          blockedReason={moderationBlockedReason(actor, row)}
        />
      ),
    },
  ];
}
