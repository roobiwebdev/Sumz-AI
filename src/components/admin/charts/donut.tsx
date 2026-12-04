import { formatMetric, type MetricFormat } from "@/lib/metric-format";
import { cn } from "@/lib/cn";
import { CHART_TONES, type ChartTone } from "./tones";

export type DonutSlice = { key: string; label: string; value: number; tone: ChartTone };

const RADIUS = 15.9155;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const STROKE = 3.6;
const SLICE_GAP = 0.6;

/**
 * SOURCE OF TRUTH KEYWORDS: Donut, donut chart, share breakdown, channel mix, pie, part of whole
 * WHAT:  A donut of shares with the total in the middle and a legend listing each slice's value and percent.
 * WHY:   Stroke-dasharray arcs on a circle of circumference 100 need no path math. The legend states
 *        every number in text, so the drawing itself is a labelled image.
 * WHERE: Channel mix panel on /admin.
 */
export function Donut({ title, slices, format, centerLabel }: { title: string; slices: DonutSlice[]; format: MetricFormat; centerLabel: string }) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const arcs = toArcs(slices, total);
  const summary = slices.map((slice) => `${slice.label} ${share(slice.value, total)}`).join(", ");
  return (
    <figure className="flex flex-col items-center gap-5">
      <div className="relative size-36 shrink-0">
        <svg viewBox="0 0 42 42" className="size-full -rotate-90" role="img" aria-label={`${title}: ${total === 0 ? "no data" : summary}`}>
          <circle cx="21" cy="21" r={RADIUS} fill="none" strokeWidth={STROKE} className="stroke-surface-raised" />
          {arcs.map((arc) => (
            <circle
              key={arc.key}
              cx="21"
              cy="21"
              r={RADIUS}
              fill="none"
              strokeWidth={STROKE}
              strokeDasharray={`${arc.length} ${CIRCUMFERENCE - arc.length}`}
              strokeDashoffset={-arc.offset}
              className={CHART_TONES[arc.tone].stroke}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center" aria-hidden>
          <span className="font-display text-xl font-bold tabular-nums">{formatMetric(total, format)}</span>
          <span className="text-[11px] text-subtle">{centerLabel}</span>
        </div>
      </div>
      <ul className="w-full min-w-0 space-y-2 text-sm">
        {slices.map((slice) => (
          <li key={slice.key} className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2 text-muted">
              <span className={cn("size-2.5 shrink-0 rounded-full", CHART_TONES[slice.tone].swatch)} aria-hidden />
              <span className="truncate">{slice.label}</span>
            </span>
            <span className="shrink-0 whitespace-nowrap tabular-nums">
              {formatMetric(slice.value, format)} <span className="text-subtle">· {share(slice.value, total)}</span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

function toArcs(slices: DonutSlice[], total: number) {
  if (total === 0) return [];
  let offset = 0;
  return slices
    .filter((slice) => slice.value > 0)
    .map((slice) => {
      const full = (slice.value / total) * CIRCUMFERENCE;
      const arc = { key: slice.key, tone: slice.tone, offset, length: Math.max(0, full - SLICE_GAP) };
      offset += full;
      return arc;
    });
}

function share(value: number, total: number): string {
  return total === 0 ? "0%" : formatMetric(value / total, "percent");
}
