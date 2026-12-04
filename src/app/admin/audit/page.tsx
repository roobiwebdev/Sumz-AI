import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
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
      <AdminPageHeader title="Audit log" description={`${formatMetric(total, "count")} recorded admin and system actions, newest first`} />
      <Panel title="Activity" description="Bans, unbans and daily maintenance runs">
        <AuditList entries={entries} emptyText="No admin actions recorded yet." />
      </Panel>
      <Pagination pathname="/admin/audit" page={page} pageSize={AUDIT_PAGE_SIZE} total={total} query={{}} />
    </div>
  );
}
