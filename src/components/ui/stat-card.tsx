import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Badge } from "./badge";
import { Card } from "./card";

export type StatDelta = { value: string; direction: "up" | "down"; good: boolean };

/**
 * SOURCE OF TRUTH KEYWORDS: StatCard, KPI card, metric tile, delta, InsightX stat
 * WHAT:  A KPI tile: icon chip, label, big number, optional delta pill and caption.
 * WHY:   Admin and the library show headline numbers the same way; the first tile usually glows.
 * WHERE: src/app/admin/*, library header.
 */
export function StatCard({
  icon: Icon,
  label,
  value,
  delta,
  caption,
  tone = "plain",
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  delta?: StatDelta;
  caption?: string;
  tone?: "plain" | "glow";
}) {
  return (
    <Card tone={tone} className="flex flex-col p-5">
      <span className="inline-flex size-10 items-center justify-center rounded-xl border border-border bg-surface-raised text-brand">
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <p className="mt-8 text-sm text-muted">{label}</p>
      <div className="mt-1 flex flex-wrap items-center gap-2.5">
        <span className="font-display text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">{value}</span>
        {delta ? <DeltaBadge delta={delta} /> : null}
      </div>
      {caption ? <p className="mt-2 text-xs text-subtle">{caption}</p> : null}
    </Card>
  );
}

function DeltaBadge({ delta }: { delta: StatDelta }) {
  const Arrow = delta.direction === "up" ? ArrowUpRight : ArrowDownRight;
  return (
    <Badge tone={delta.good ? "success" : "danger"}>
      <Arrow className="size-3" aria-hidden />
      {delta.value}
      <span className="sr-only">{delta.good ? " (improvement)" : " (worse)"}</span>
    </Badge>
  );
}
