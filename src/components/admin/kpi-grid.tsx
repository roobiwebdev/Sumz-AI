import { CircleCheck, FileText, Gauge, Receipt, Timer, UserPlus, Users, Wallet, type LucideIcon } from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { formatMetric, type MetricFormat } from "@/lib/metric-format";
import type { AdminDashboard } from "@/server/admin/metrics";
import { kpiDelta, type BetterWhen } from "./kpi-delta";
import { MetricStrip } from "./metric-strip";

type Kpis = AdminDashboard["kpis"];
type KpiKey = keyof Kpis["current"];

type MetricSpec = { key: KpiKey; label: string; icon: LucideIcon; format: MetricFormat; betterWhen: BetterWhen };

const HEADLINES: MetricSpec[] = [
  { key: "summaries", label: "Summaries", icon: FileText, format: "count", betterWhen: "up" },
  { key: "successRate", label: "Success rate", icon: CircleCheck, format: "percent", betterWhen: "up" },
  { key: "activeUsers", label: "Active users", icon: Users, format: "count", betterWhen: "up" },
  { key: "spendMicros", label: "Total spend", icon: Wallet, format: "usd", betterWhen: "down" },
];

const SECONDARY: MetricSpec[] = [
  { key: "newSignups", label: "New signups", icon: UserPlus, format: "count", betterWhen: "up" },
  { key: "costPerSummaryMicros", label: "Cost per summary", icon: Receipt, format: "usd", betterWhen: "down" },
  { key: "p50Ms", label: "p50 latency", icon: Gauge, format: "ms", betterWhen: "down" },
  { key: "p95Ms", label: "p95 latency", icon: Timer, format: "ms", betterWhen: "down" },
];

/**
 * SOURCE OF TRUTH KEYWORDS: KpiGrid, headline metrics, KPI row, summaries success spend latency signups, StatCard
 * WHAT:  The dashboard's four headline KPI cards (the first one glows) and a strip of four secondary
 *        numbers, each against the previous period.
 * WHY:   Four big numbers read at a glance like the InsightX cards; the rest stay visible without
 *        doubling the height of the page.
 * WHERE: src/app/admin/page.tsx.
 */
export function KpiGrid({ kpis, rangeLabel }: { kpis: Kpis; rangeLabel: string }) {
  const { current, previous } = kpis;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {HEADLINES.map((spec, index) => (
          <StatCard
            key={spec.key}
            tone={index === 0 ? "glow" : "plain"}
            icon={spec.icon}
            label={spec.label}
            value={formatMetric(current[spec.key], spec.format)}
            delta={kpiDelta(current[spec.key], previous[spec.key], spec.betterWhen)}
            caption={previousCaption(previous[spec.key], spec.format, rangeLabel)}
          />
        ))}
      </div>
      <MetricStrip metrics={SECONDARY.map((spec) => ({ ...spec, value: current[spec.key], previous: previous[spec.key] }))} />
    </div>
  );
}

function previousCaption(previous: number | null, format: MetricFormat, rangeLabel: string): string {
  return previous === null ? `No data for the previous ${rangeLabel}` : `${formatMetric(previous, format)} the previous ${rangeLabel}`;
}
