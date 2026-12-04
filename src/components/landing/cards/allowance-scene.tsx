import { RotateCcw } from "lucide-react";
import { easeInOut, envelope, span } from "@/components/landing/film/ease";
import { cn } from "@/lib/cn";

const USES = [700, 1300, 1900, 2500];

/**
 * SOURCE OF TRUTH KEYWORDS: AllowanceScene, daily allowance, summaries left, quota meter, midnight UTC reset
 * WHAT:  A meter of today's free summaries ticking down and refilling at midnight UTC.
 * WHY:   The free tier is the whole pricing story; the limit comes from SUMMARY_DAILY_LIMIT via props.
 * WHERE: src/components/landing/sections/*.
 */
export function AllowanceScene({ t, limit }: { t: number; limit: number }) {
  const reset = span(t, 4300, 5000);
  const used = reset > 0 ? Math.round(USES.length * (1 - easeInOut(reset))) : USES.filter((u) => t >= u).length;
  const left = limit - used;
  const bump = Math.max(...USES.map((u) => 1 - span(t, u, u + 300)).map((v, n) => (t >= (USES[n] ?? 0) ? v : 0)));
  const resetLabel = envelope(t, 3800, 4100, 5300, 5700);
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-8">
      <p className="font-display text-6xl font-black tabular-nums" style={{ transform: `scale(${1 + bump * 0.08})` }}>
        <span className="text-gradient-brand">{left}</span>
        <span className="text-2xl text-subtle"> / {limit}</span>
      </p>
      <p className="mt-1 text-sm text-muted">summaries left today</p>
      <div className="mt-5 grid w-full max-w-xs gap-[3px]" style={{ gridTemplateColumns: `repeat(${limit}, minmax(0, 1fr))` }}>
        {Array.from({ length: limit }, (_, n) => {
          const spent = n >= limit - used;
          return <span key={n} className={cn("h-5 rounded-[3px]", spent ? "bg-surface-raised" : "bg-brand-gradient")} />;
        })}
      </div>
      <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-brand" style={{ opacity: resetLabel }}>
        <RotateCcw className="size-3.5" style={{ transform: `rotate(${-reset * 360}deg)` }} />
        Resets at midnight UTC
      </p>
    </div>
  );
}
