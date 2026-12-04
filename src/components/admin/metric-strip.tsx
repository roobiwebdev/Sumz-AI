import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatMetric, type MetricFormat } from "@/lib/metric-format";
import { kpiDelta, type BetterWhen } from "./kpi-delta";

export type StripMetric = {
  key: string;
  label: string;
  icon: LucideIcon;
  format: MetricFormat;
  betterWhen: BetterWhen;
  value: number | null;
  previous: number | null;
};

/**
 * SOURCE OF TRUTH KEYWORDS: MetricStrip, secondary KPIs, compact metrics row, signups cost latency, delta pill
 * WHAT:  One card holding several smaller metrics side by side, each with its delta pill.
 * WHY:   Secondary numbers stay on screen without competing with the four headline cards.
 * WHERE: KpiGrid.
 */
export function MetricStrip({ metrics }: { metrics: StripMetric[] }) {
  return (
    <Card>
      <dl className="grid grid-cols-2 divide-border lg:grid-cols-4 lg:divide-x">
        {metrics.map((metric) => {
          const delta = kpiDelta(metric.value, metric.previous, metric.betterWhen);
          return (
            <div key={metric.key} className="flex min-w-0 items-center gap-3 px-5 py-4">
              <span className="hidden size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-raised text-muted sm:inline-flex">
                <metric.icon className="size-4" aria-hidden />
              </span>
              <div className="min-w-0">
                <dt className="truncate text-xs text-muted">{metric.label}</dt>
                <dd className="mt-0.5 flex flex-wrap items-center gap-2">
                  <span className="font-display text-lg font-bold tracking-tight tabular-nums">{formatMetric(metric.value, metric.format)}</span>
                  {delta ? (
                    <Badge tone={delta.good ? "success" : "danger"}>
                      {delta.value}
                      <span className="sr-only">{delta.good ? "(improvement)" : "(worse)"}</span>
                    </Badge>
                  ) : null}
                </dd>
              </div>
            </div>
          );
        })}
      </dl>
    </Card>
  );
}
