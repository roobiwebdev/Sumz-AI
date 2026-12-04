import { formatMetric, type MetricFormat } from "@/lib/metric-format";
import { cn } from "@/lib/cn";
import { CHART_TONES, type ChartTone } from "./tones";

export type BarListItem = { key: string; label: string; value: number | null; secondary?: number | null; hint?: string };

/**
 * SOURCE OF TRUTH KEYWORDS: BarList, horizontal bars, ranked list, breakdown bars, p50 p95 bars, failure reasons
 * WHAT:  A ranked list of labelled horizontal bars, optionally with a second, fainter bar behind each one
 *        (e.g. p95 behind p50).
 * WHY:   Breakdowns read best as sorted bars with the number in text next to them; plain HTML, so it is
 *        accessible as a list without extra work.
 * WHERE: Failure reasons and stage latency panels on /admin.
 */
export function BarList({
  items,
  format,
  tone,
  secondaryTone,
  label,
}: {
  items: BarListItem[];
  format: MetricFormat;
  tone: ChartTone;
  secondaryTone?: ChartTone;
  label: string;
}) {
  const max = Math.max(1, ...items.flatMap((item) => [item.value ?? 0, item.secondary ?? 0]));
  return (
    <ul aria-label={label} className="space-y-4">
      {items.map((item) => (
        <li key={item.key} className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-muted">{item.label}</span>
            <span className="shrink-0 font-medium tabular-nums">
              {formatMetric(item.value, format)}
              {item.hint ? <span className="ml-1.5 text-xs text-muted">{item.hint}</span> : null}
            </span>
          </div>
          <div className="relative h-2.5 overflow-hidden rounded-full bg-foreground/6" aria-hidden>
            {item.secondary != null && secondaryTone ? (
              <div
                className={cn("absolute inset-y-0 left-0 rounded-full opacity-35", CHART_TONES[secondaryTone].swatch)}
                style={{ width: `${(item.secondary / max) * 100}%` }}
              />
            ) : null}
            <div
              className={cn("absolute inset-y-0 left-0 rounded-full", CHART_TONES[tone].swatch)}
              style={{ width: `${((item.value ?? 0) / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
