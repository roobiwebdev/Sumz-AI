import { cn } from "@/lib/cn";
import { areaPath, linePath, niceMax, PLOT_SIZE } from "./scale";
import { CHART_TONES, type ChartTone } from "./tones";

/**
 * SOURCE OF TRUTH KEYWORDS: Sparkline, mini chart, trend line, KPI trend, inline chart
 * WHAT:  A tiny trend line with a faint area, no axes.
 * WHY:   Gives each KPI card a sense of direction; decorative because the card states the number in text.
 * WHERE: KpiCard on /admin.
 */
export function Sparkline({ values, tone, className }: { values: number[]; tone: ChartTone; className?: string }) {
  if (values.length < 2) return null;
  const max = niceMax(Math.max(...values));
  return (
    <svg viewBox={`0 0 ${PLOT_SIZE} ${PLOT_SIZE}`} preserveAspectRatio="none" className={cn("h-10 w-full", className)} aria-hidden>
      <path d={areaPath(values, max)} className={CHART_TONES[tone].area} />
      <path d={linePath(values, max)} fill="none" strokeWidth={1.5} vectorEffect="non-scaling-stroke" className={CHART_TONES[tone].stroke} />
    </svg>
  );
}
