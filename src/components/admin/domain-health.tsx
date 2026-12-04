"use client";

import { useState } from "react";
import { formatMetric } from "@/lib/metric-format";
import { cn } from "@/lib/cn";
import type { DomainHealth as DomainRow } from "@/server/admin/metrics";
import { DataTable, type Column } from "./data-table";
import { PanelEmpty } from "./panel";

type View = "failing" | "slowest";

const VIEWS: Array<{ id: View; label: string }> = [
  { id: "failing", label: "Failing" },
  { id: "slowest", label: "Slowest" },
];

const COLUMNS: Column<DomainRow>[] = [
  { key: "domain", header: "Domain", className: "max-w-48 truncate font-medium", cell: (row) => row.domain },
  { key: "requests", header: "Requests", align: "right", cell: (row) => formatMetric(row.requests, "count") },
  {
    key: "failures",
    header: "Failed",
    align: "right",
    cell: (row) => (
      <span className={cn(row.failures > 0 && "text-danger")}>
        {formatMetric(row.failures, "count")} <span className="text-subtle">({formatMetric(row.failureRate, "percent")})</span>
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
      <div role="tablist" aria-label="Rank domains by" className="inline-flex rounded-full border border-border bg-background/60 p-1">
        {VIEWS.map((option) => (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={view === option.id}
            onClick={() => setView(option.id)}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium transition-colors",
              view === option.id ? "bg-surface-raised text-foreground ring-1 ring-border-strong" : "text-muted hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <PanelEmpty>{view === "failing" ? "No domain failed in this range." : "Not enough summaries per domain yet."}</PanelEmpty>
      ) : (
        <DataTable caption={`${view === "failing" ? "Failing" : "Slowest"} domains`} columns={COLUMNS} rows={rows} rowKey={(row) => row.domain} />
      )}
    </div>
  );
}
