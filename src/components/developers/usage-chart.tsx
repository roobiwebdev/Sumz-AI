"use client";

import { BarChart3 } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import type { ApiUsage } from "@/server/developers";
import { Panel } from "./primitives";

const ALL_KEYS = "all";
const dayLabel = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });

type Day = { date: string; ok: number; error: number };

function sumSeries(usage: ApiUsage, keyFilter: string): Day[] {
  const series = usage.series.filter((s) => keyFilter === ALL_KEYS || (s.keyId ?? "") === keyFilter);
  return usage.days.map((date, i) => ({
    date,
    ok: series.reduce((total, s) => total + (s.ok[i] ?? 0), 0),
    error: series.reduce((total, s) => total + (s.error[i] ?? 0), 0),
  }));
}

function label(date: string): string {
  return dayLabel.format(new Date(`${date}T00:00:00Z`));
}

/**
 * SOURCE OF TRUTH KEYWORDS: UsageChart, API usage chart, requests per day, per key filter, bar chart, error rate
 * WHAT:  Stacked daily bars (successful vs failed requests) for the last 14 UTC days, filterable by key,
 *        with totals and a focusable, labelled bar per day.
 * WHY:   Hand-rolled bars keep the bundle free of a chart library; numbers come from the usage ledger.
 * WHERE: /app/developers.
 */
export function UsageChart({ usage, keyNames }: { usage: ApiUsage; keyNames: Record<string, string> }) {
  const [keyFilter, setKeyFilter] = useState(ALL_KEYS);
  const [active, setActive] = useState<number | null>(null);
  const selectId = useId();
  const days = useMemo(() => sumSeries(usage, keyFilter), [usage, keyFilter]);
  const max = Math.max(1, ...days.map((d) => d.ok + d.error));
  const total = days.reduce((t, d) => t + d.ok + d.error, 0);
  const errors = days.reduce((t, d) => t + d.error, 0);
  const focused = active === null ? null : days[active];
  const options = usage.series.map((s) => ({ value: s.keyId ?? "", label: s.keyId ? (keyNames[s.keyId] ?? "Revoked key") : "Unauthenticated" }));

  return (
    <Panel
      id="usage"
      title="API usage"
      description="Requests per day over the last 14 days (UTC)."
      action={
        <div>
          <label htmlFor={selectId} className="sr-only">
            Filter by key
          </label>
          <select
            id={selectId}
            value={keyFilter}
            onChange={(e) => setKeyFilter(e.target.value)}
            className="h-9 max-w-[220px] rounded-full border border-border bg-surface-raised px-3 text-sm text-foreground focus:border-brand/70 focus:outline-none"
          >
            <option value={ALL_KEYS}>All keys</option>
            {options.map((o) => (
              <option key={o.value || "none"} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      }
    >
      <dl className="grid grid-cols-3 gap-3">
        <Stat label="Requests" value={total.toLocaleString("en")} />
        <Stat label="Errors" value={errors.toLocaleString("en")} />
        <Stat label="Error rate" value={total ? `${((errors / total) * 100).toFixed(1)}%` : "—"} />
      </dl>

      {total === 0 ? (
        <div className="mt-6 flex h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong text-center">
          <BarChart3 className="size-5 text-subtle" aria-hidden />
          <p className="mt-2 text-sm text-muted">No API requests in the last 14 days.</p>
        </div>
      ) : (
        <div className="mt-6">
          <p aria-live="polite" className="h-5 text-xs text-muted">
            {focused ? `${label(focused.date)}: ${focused.ok} ok, ${focused.error} failed` : "Hover or focus a bar for details"}
          </p>
          <div role="list" aria-label="Requests per day" className="mt-2 flex h-44 items-end gap-1 sm:gap-1.5" onMouseLeave={() => setActive(null)}>
            {days.map((day, i) => (
              <Bar key={day.date} day={day} max={max} active={active === i} onActivate={() => setActive(i)} onLeave={() => setActive(null)} />
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[11px] text-subtle" aria-hidden>
            <span>{label(days[0]?.date ?? "")}</span>
            <span>{label(days[Math.floor(days.length / 2)]?.date ?? "")}</span>
            <span>Today</span>
          </div>
          <div className="mt-3 flex gap-4 text-xs text-muted" aria-hidden>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-brand-gradient" /> Succeeded
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-danger/80" /> Failed
            </span>
          </div>
        </div>
      )}
    </Panel>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-background/40 px-3 py-2.5 sm:px-4">
      <dt className="text-xs text-subtle">{label}</dt>
      <dd className="mt-0.5 font-display text-lg font-bold tabular-nums sm:text-xl">{value}</dd>
    </div>
  );
}

function Bar({ day, max, active, onActivate, onLeave }: { day: Day; max: number; active: boolean; onActivate: () => void; onLeave: () => void }) {
  const total = day.ok + day.error;
  return (
    <div
      role="listitem"
      tabIndex={0}
      aria-label={`${label(day.date)}: ${total} requests, ${day.error} failed`}
      onMouseEnter={onActivate}
      onFocus={onActivate}
      onBlur={onLeave}
      className="group flex h-full min-w-0 flex-1 flex-col justify-end rounded-md focus-visible:outline-offset-4"
    >
      <div
        className={cn("flex w-full flex-col justify-end overflow-hidden rounded-md transition-opacity", active ? "opacity-100" : "opacity-85 group-hover:opacity-100")}
        style={{ height: `${Math.max(total ? 3 : 1.5, (total / max) * 100)}%` }}
      >
        {day.error > 0 ? <div className="w-full bg-danger/80" style={{ height: `${(day.error / Math.max(1, total)) * 100}%` }} /> : null}
        <div className={cn("w-full flex-1", total ? "bg-brand-gradient" : "bg-border")} />
      </div>
    </div>
  );
}
