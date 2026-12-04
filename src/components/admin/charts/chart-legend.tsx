import { cn } from "@/lib/cn";
import type { ChartTone } from "./tones";
import { CHART_TONES } from "./tones";

/**
 * SOURCE OF TRUTH KEYWORDS: ChartLegend, legend, series key, color swatch
 * WHAT:  A row of colored swatches naming each series.
 * WHERE: StackedBars, ActivityPanel.
 */
export function ChartLegend({ items }: { items: Array<{ key: string; label: string; tone: ChartTone }> }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
      {items.map((item) => (
        <li key={item.key} className="flex items-center gap-1.5">
          <span className={cn("size-2 rounded-full", CHART_TONES[item.tone].swatch)} aria-hidden />
          {item.label}
        </li>
      ))}
    </ul>
  );
}
