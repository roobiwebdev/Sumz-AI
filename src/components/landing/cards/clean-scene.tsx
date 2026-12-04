import { easeInOut, envelope, span } from "@/components/landing/film/ease";
import { cn } from "@/lib/cn";

const PIECES = [
  { label: "Ad", at: 900, className: "top-6 right-6 h-24 w-28" },
  { label: "Pop-up", at: 1700, className: "top-16 left-1/2 h-20 w-36 -translate-x-1/2" },
  { label: "Cookie banner", at: 2500, className: "bottom-5 inset-x-6 h-9" },
] as const;

/**
 * SOURCE OF TRUTH KEYWORDS: CleanScene, clean reading, clutter peel, ads stripped, reader view, looping scene
 * WHAT:  Ads, a pop-up and a cookie banner peel off an article until only its text glows.
 * WHY:   Shows that only the article is summarized instead of explaining it.
 * WHERE: src/components/landing/sections/*.
 */
export function CleanScene({ t }: { t: number }) {
  const back = span(t, 4600, 5200);
  const glow = envelope(t, 3200, 3600, 4300, 4700);
  return (
    <div className="absolute inset-x-8 top-6 bottom-0 rounded-t-2xl border border-b-0 border-border-strong bg-surface-raised p-5">
      <div className="h-3 w-24 rounded-full bg-border-strong" />
      <div className="mt-3 h-5 w-3/4 rounded-md bg-foreground/80" />
      <div
        className="mt-4 space-y-2"
        style={{ filter: `drop-shadow(0 0 ${glow * 10}px color-mix(in oklab, var(--color-brand) 60%, transparent))` }}
      >
        {[100, 92, 96, 70, 88].map((w, i) => (
          <div
            key={w + i}
            className="h-2 rounded-full"
            style={{
              width: `${w}%`,
              background: glow > 0.05 ? "var(--color-brand)" : "var(--color-border-strong)",
              opacity: 0.55 + glow * 0.45,
            }}
          />
        ))}
      </div>
      {PIECES.map((p, i) => {
        const peel = easeInOut(span(t, p.at, p.at + 500)) * (1 - back);
        const spot = span(t, p.at - 350, p.at - 100) * (1 - span(t, p.at, p.at + 150));
        return (
          <div
            key={p.label}
            className={cn(
              "absolute flex items-center justify-center rounded-lg border border-border-strong bg-[repeating-linear-gradient(135deg,var(--color-surface)_0_8px,var(--color-border)_8px_16px)] text-[11px] font-semibold text-muted",
              p.className,
            )}
            style={{
              opacity: 1 - peel,
              transform: `translate(${peel * (i % 2 ? 40 : -40)}px, ${-peel * 30}px) rotate(${peel * (i % 2 ? 6 : -6)}deg)`,
              filter: peel > 0 ? `blur(${peel * 4}px)` : undefined,
            }}
          >
            {p.label}
            {spot > 0 ? (
              <span className="absolute -inset-1 rounded-xl border-2 border-dashed border-brand-strong" style={{ opacity: spot }} />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
