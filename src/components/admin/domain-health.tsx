"use client";

import { useState } from "react";
import { formatMetric } from "@/lib/metric-format";
import { cn } from "@/lib/cn";
import type { DomainHealth as DomainRow } from "@/server/admin/metrics";
import { DataTable, type Column } from "./data-table";
import { PanelEmpty } from "./panel";
import { SegmentedTabs } from "./segmented-tabs";

type View = "failing" | "slowest";

const VIEWS: Array<{ value: View; label: string }> = [
  { value: "failing", label: "Failing" },
  { value: "slowest", label: "Slowest" },
];

const COLUMNS: Column<DomainRow>[] = [
  { key: "domain", header: "Domain", className: "max-w-48 truncate font-medium", cell: (row) => <DomainCell domain={row.domain} /> },
  { key: "requests", header: "Requests", align: "right", cell: (row) => formatMetric(row.requests, "count") },
  {
    key: "failures",
    header: "Failed",
    align: "right",
    cell: (row) => (
      <span className={cn(row.failures > 0 && "text-danger")}>
        {formatMetric(row.failures, "count")} <span className="text-muted">({formatMetric(row.failureRate, "percent")})</span>
      </span>
    ),
  },
  { key: "p50", header: "p50", align: "right", cell: (row) => formatMetric(row.p50Ms, "ms") },
  { key: "p95", header: "p95", align: "right", cell: (row) => formatMetric(row.p95Ms, "ms") },
];

/**
 * SOURCE OF TRUTH KEYWORDS: DomainHealthTable, failing domains, slowest domains, tabs, per-domain latency
 * WHAT:  The domains table with a Failing / Slowest toggle.
 * WHY:   Both rankings come from one query; switching is instant client state, not a new request.
 * WHERE: src/components/admin/reliability-panels.tsx.
 */
export function DomainHealthTable({ failing, slowest }: { failing: DomainRow[]; slowest: DomainRow[] }) {
  const [view, setView] = useState<View>(failing.length > 0 ? "failing" : "slowest");
  const rows = view === "failing" ? failing : slowest;
  return (
    <div className="space-y-4">
      <SegmentedTabs label="Rank domains by" options={VIEWS} value={view} onChange={setView} />
      {rows.length === 0 ? (
        <PanelEmpty>{view === "failing" ? "No domain failed in this range." : "Not enough summaries per domain yet."}</PanelEmpty>
      ) : (
        <DataTable caption={`${view === "failing" ? "Failing" : "Slowest"} domains`} columns={COLUMNS} rows={rows} rowKey={(row) => row.domain} />
      )}
    </div>
  );
}

function DomainCell({ domain }: { domain: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-raised font-mono text-[11px] text-muted uppercase" aria-hidden>
        {domain.slice(0, 1)}
      </span>
      <span className="truncate">{domain}</span>
    </span>
  );
}
