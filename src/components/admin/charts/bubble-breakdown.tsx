import { formatMetric, type MetricFormat } from "@/lib/metric-format";
import { cn } from "@/lib/cn";

export type BubbleItem = { key: string; label: string; value: number };

const MAX_DIAMETER = 132;
const MIN_DIAMETER = 44;

/* Rank-ordered spots (center, in % of the stage) and token colors: the biggest share sits left of center
   and glows, smaller ones cluster around it (stacked on top so their labels stay readable). */
const SPOTS = [
  { left: 40, top: 46, bubble: "bg-brand-gradient text-on-brand shadow-ember", dot: "bg-brand-strong", text: "text-2xl" },
  { left: 75, top: 56, bubble: "bg-brand/30 text-foreground ring-1 ring-brand/30", dot: "bg-brand/60", text: "text-base" },
  { left: 15, top: 76, bubble: "bg-foreground/12 text-foreground ring-1 ring-border-strong", dot: "bg-foreground/40", text: "text-sm" },
  { left: 76, top: 15, bubble: "bg-brand/12 text-foreground ring-1 ring-brand/20", dot: "bg-brand/30", text: "text-xs" },
  { left: 16, top: 18, bubble: "bg-foreground/6 text-muted ring-1 ring-border", dot: "bg-foreground/20", text: "text-xs" },
] as const;

/**
 * SOURCE OF TRUTH KEYWORDS: BubbleBreakdown, bubble chart, share breakdown, channel mix, part of whole, InsightX bubbles
 * WHAT:  Up to five shares drawn as overlapping circles whose area matches their share, with the percent
 *        inside and a legend that states every count in text.
 * WHY:   Reads faster than a donut for three to five parts. Sizes use the square root of the share so area,
 *        not diameter, carries the value. Colors are token classes, so both themes work.
 * WHERE: ChannelPanel on /admin.
 */
export function BubbleBreakdown({ title, items, format }: { title: string; items: BubbleItem[]; format: MetricFormat }) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const ranked = [...items].sort((first, second) => second.value - first.value).slice(0, SPOTS.length);
  const largest = ranked[0]?.value ?? 0;
  const summary = ranked.map((item) => `${item.label} ${share(item.value, total)}`).join(", ");
  return (
    <figure className="flex flex-1 flex-col justify-between gap-6">
      <div role="img" aria-label={`${title}: ${total === 0 ? "no data" : summary}`} className="relative mx-auto h-48 w-full max-w-xs">
        {total === 0 ? (
          <span className="absolute inset-0 flex items-center justify-center text-sm text-muted">No summaries in this range</span>
        ) : (
          ranked.map((item, rank) => {
            const spot = SPOTS[rank];
            if (!spot || item.value === 0) return null;
            const diameter = Math.max(MIN_DIAMETER, MAX_DIAMETER * Math.sqrt(item.value / largest));
            return (
              <span
                key={item.key}
                aria-hidden
                className={cn(
                  "absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-display font-bold tabular-nums",
                  spot.bubble,
                  spot.text,
                )}
                style={{ left: `${spot.left}%`, top: `${spot.top}%`, width: diameter, height: diameter, zIndex: rank + 1 }}
              >
                {share(item.value, total)}
              </span>
            );
          })
        )}
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        {ranked.map((item, rank) => (
          <li key={item.key} className="flex min-w-0 items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2 text-muted">
              <span className={cn("size-2.5 shrink-0 rounded-full", SPOTS[rank]?.dot)} aria-hidden />
              <span className="truncate">{item.label}</span>
            </span>
            <span className="shrink-0 tabular-nums">{formatMetric(item.value, format)}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

function share(value: number, total: number): string {
  return total === 0 ? "0%" : formatMetric(value / total, "percent");
}
