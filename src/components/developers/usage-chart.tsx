"use client";

import { Activity } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { ChartDataTable } from "@/components/admin/charts/chart-data-table";
import { PLOT_SIZE, xAt, yAt } from "@/components/admin/charts/scale";
import { useHoverIndex } from "@/components/admin/charts/use-hover-index";
import { cn } from "@/lib/cn";
import type { ApiUsage } from "@/server/developers";
import { requestTicks, smoothAreaPath, smoothPath } from "./chart-math";
import { DevSection, FilterSelect } from "./primitives";

const ALL_KEYS = "all";
const X_LABEL_COUNT = 5;
const dayLabel = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const longDayLabel = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

type Day = { date: string; ok: number; error: number };

function sumSeries(usage: ApiUsage, keyFilter: string): Day[] {
  const series = usage.series.filter((entry) => keyFilter === ALL_KEYS || (entry.keyId ?? "") === keyFilter);
  return usage.days.map((date, index) => ({
    date,
    ok: series.reduce((total, entry) => total + (entry.ok[index] ?? 0), 0),
    error: series.reduce((total, entry) => total + (entry.error[index] ?? 0), 0),
  }));
}

function utcDay(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

function plural(count: number, word: string): string {
  return `${count.toLocaleString("en")} ${word}${count === 1 ? "" : "s"}`;
}

/**
 * SOURCE OF TRUTH KEYWORDS: UsageChart, API usage chart, requests per day, smooth area chart, hover tooltip, per key filter
 * WHAT:  An InsightX-style smooth area chart of API requests per day over the last 14 UTC days, with failed
 *        requests as a second line, a dashed hover line and tooltip (pointer or arrow keys), and a key filter.
 * WHY:   Hand-rolled SVG keeps the bundle free of a chart library; numbers come from the usage ledger. Axis text
 *        is HTML so it stays crisp, and a hidden table gives screen readers every value.
 * WHERE: /app/developers.
 */
export function UsageChart({ usage, keyNames }: { usage: ApiUsage; keyNames: Record<string, string> }) {
  const [keyFilter, setKeyFilter] = useState(ALL_KEYS);
  const days = useMemo(() => sumSeries(usage, keyFilter), [usage, keyFilter]);
  const total = days.reduce((sum, day) => sum + day.ok + day.error, 0);
  const options = [
    { value: ALL_KEYS, label: "All keys" },
    ...usage.series.map((entry) => ({ value: entry.keyId ?? "", label: entry.keyId ? (keyNames[entry.keyId] ?? "Revoked key") : "Unauthenticated" })),
  ];

  return (
    <DevSection
      id="usage"
      title="API usage"
      description="Requests per day over the last 14 days (UTC)."
      action={<FilterSelect label="Filter by key" value={keyFilter} onChange={setKeyFilter} options={options} />}
    >
      {total === 0 ? <EmptyUsage /> : <AreaChart days={days} />}
    </DevSection>
  );
}

function EmptyUsage() {
  return (
    <div className="flex h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong text-center">
      <Activity className="size-5 text-subtle" aria-hidden />
      <p className="mt-2 text-sm text-muted">No API requests in the last 14 days.</p>
    </div>
  );
}

function AreaChart({ days }: { days: Day[] }) {
  const gradientId = `usage-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const totals = days.map((day) => day.ok + day.error);
  const ticks = requestTicks(Math.max(...totals));
  const max = ticks.at(-1) ?? 1;
  const totalPoints = totals.map((value, index) => ({ x: xAt(index, days.length), y: yAt(value, max) }));
  const failedPoints = days.map((day, index) => ({ x: xAt(index, days.length), y: yAt(day.error, max) }));
  const { index, handlers } = useHoverIndex(days.length, "point");
  const active = index === null ? null : days[index];
  const labels = days.map((day) => dayLabel.format(utcDay(day.date)));
  const requests = totals.reduce((sum, value) => sum + value, 0);
  const failed = days.reduce((sum, day) => sum + day.error, 0);

  return (
    <figure>
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <LegendItem swatch="bg-brand" label="Requests" value={requests} />
        <LegendItem swatch="bg-danger" label="Failed" value={failed} />
      </div>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
        <div className="relative h-56 text-right font-mono text-[11px] text-subtle sm:h-64" aria-hidden>
          <span className="invisible block h-0">{max.toLocaleString("en")}</span>
          {ticks.map((tick) => (
            <span key={tick} className="absolute right-0 -translate-y-1/2 tabular-nums" style={{ top: `${yAt(tick, max)}%` }}>
              {tick.toLocaleString("en")}
            </span>
          ))}
        </div>
        <div className="relative h-56 sm:h-64">
          {ticks.map((tick) => (
            <div key={tick} aria-hidden className="absolute inset-x-0 border-t border-border" style={{ top: `${yAt(tick, max)}%` }} />
          ))}
          <svg viewBox={`0 0 ${PLOT_SIZE} ${PLOT_SIZE}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" style={{ stopColor: "var(--color-brand-strong)", stopOpacity: 0.38 }} />
                <stop offset="100%" style={{ stopColor: "var(--color-brand-strong)", stopOpacity: 0 }} />
              </linearGradient>
            </defs>
            <path d={smoothAreaPath(totalPoints)} fill={`url(#${gradientId})`} />
            <path d={smoothPath(failedPoints)} fill="none" strokeWidth={1.5} vectorEffect="non-scaling-stroke" className="stroke-danger/80" />
            <path d={smoothPath(totalPoints)} fill="none" strokeWidth={2.5} strokeLinecap="round" vectorEffect="non-scaling-stroke" className="stroke-brand" />
          </svg>
          <div
            role="img"
            tabIndex={0}
            aria-label={`API requests per day. ${plural(requests, "request")}, ${failed.toLocaleString("en")} failed. Use the left and right arrow keys to read each day.`}
            className="absolute inset-0 touch-pan-y rounded-md focus-visible:outline-offset-4"
            {...handlers}
          >
            {active && index !== null ? <HoverMarker day={active} left={xAt(index, days.length)} top={yAt(active.ok + active.error, max)} /> : null}
          </div>
        </div>
        <div />
        <XLabels labels={labels} />
      </div>
      <ChartDataTable
        caption="API requests per day"
        labels={labels}
        series={[
          { key: "requests", label: "Requests", tone: "brand", values: totals },
          { key: "failed", label: "Failed", tone: "danger", values: days.map((day) => day.error) },
        ]}
        format="count"
      />
    </figure>
  );
}

function LegendItem({ swatch, label, value }: { swatch: string; label: string; value: number }) {
  return (
    <span className="inline-flex items-center gap-2 text-muted">
      <span className={cn("size-2.5 rounded-full", swatch)} aria-hidden />
      {label}
      <span className="font-semibold text-foreground tabular-nums">{value.toLocaleString("en")}</span>
    </span>
  );
}

function HoverMarker({ day, left, top }: { day: Day; left: number; top: number }) {
  const total = day.ok + day.error;
  const flip = left > 60;
  return (
    <>
      <div aria-hidden className="absolute inset-y-0 border-l border-dashed border-foreground/35" style={{ left: `${left}%` }} />
      <span
        aria-hidden
        className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-brand ring-4 ring-brand/25"
        style={{ left: `${left}%`, top: `${top}%` }}
      />
      <div
        aria-live="polite"
        className={cn(
          "pointer-events-none absolute top-2 z-10 min-w-36 rounded-xl border border-border-strong bg-surface-overlay px-3 py-2",
          flip ? "-translate-x-[calc(100%+12px)]" : "translate-x-3",
        )}
        style={{ left: `${left}%` }}
      >
        <p className="text-xs text-muted">{longDayLabel.format(utcDay(day.date))}</p>
        <p className="mt-0.5 font-display text-base font-bold tabular-nums">{plural(total, "request")}</p>
        {day.error > 0 ? <p className="text-xs text-danger tabular-nums">{day.error.toLocaleString("en")} failed</p> : null}
      </div>
    </>
  );
}

function XLabels({ labels }: { labels: string[] }) {
  const count = Math.min(X_LABEL_COUNT, labels.length);
  const positions = Array.from({ length: count }, (_, step) => Math.round((step * (labels.length - 1)) / Math.max(1, count - 1)));
  return (
    <div className="relative mt-2 h-4 font-mono text-[11px] text-subtle" aria-hidden>
      {positions.map((position, order) => (
        <span
          key={position}
          className={cn(
            "absolute whitespace-nowrap",
            order === 0 ? "" : order === positions.length - 1 ? "-translate-x-full" : "-translate-x-1/2",
            order % 2 === 1 ? "max-sm:hidden" : "",
          )}
          style={{ left: `${xAt(position, labels.length)}%` }}
        >
          {labels[position]}
        </span>
      ))}
    </div>
  );
}
