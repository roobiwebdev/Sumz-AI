import type { Metadata } from "next";
import { AuditList } from "@/components/admin/audit-list";
import { Pagination } from "@/components/admin/pagination";
import { Panel } from "@/components/admin/panel";
import { parsePage } from "@/lib/admin-params";
import { formatMetric } from "@/lib/metric-format";
import { listAudit } from "@/server/admin/audit";

export const metadata: Metadata = { title: "Audit log" };

const AUDIT_PAGE_SIZE = 25;

export default async function AdminAuditPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = parsePage((await searchParams).page);
  const { entries, total } = await listAudit({ offset: (page - 1) * AUDIT_PAGE_SIZE, limit: AUDIT_PAGE_SIZE });
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Audit log</h1>
        <p className="mt-1 text-sm text-muted">{formatMetric(total, "count")} recorded admin and system actions, newest first</p>
      </div>
      <Panel title="Activity">
        <AuditList entries={entries} emptyText="No admin actions recorded yet." />
      </Panel>
      <Pagination pathname="/admin/audit" page={page} pageCount={Math.max(1, Math.ceil(total / AUDIT_PAGE_SIZE))} query={{}} />
    </div>
  );
}
