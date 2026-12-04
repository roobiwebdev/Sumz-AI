import { cn } from "@/lib/cn";

const RIM_GLOW = [
  "0 -2px 0 0 color-mix(in oklab, var(--color-brand-soft) 90%, transparent)",
  "0 -10px 30px 0 color-mix(in oklab, var(--color-brand-strong) 85%, transparent)",
  "0 -40px 120px 10px color-mix(in oklab, var(--color-brand-strong) 45%, transparent)",
  "0 -120px 220px 40px color-mix(in oklab, var(--color-brand-strong) 18%, transparent)",
  "inset 0 40px 80px -40px color-mix(in oklab, var(--color-brand-strong) 35%, transparent)",
].join(", ");

/**
 * SOURCE OF TRUTH KEYWORDS: HorizonArc, planet horizon, glowing arc, sunrise arc, hero glow, Darken arc
 * WHAT:  A huge circle the color of the page with a glowing ember rim, rising behind the hero's product frame.
 *        Dark mode reads as a planet at night, light mode as a soft sunrise (same element, gentler glow).
 * WHY:   Pure CSS, no image. The wrapper clips the circle, so it can never widen the page on phones.
 * WHERE: src/components/landing/hero.tsx.
 */
export function HorizonArc({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_35%)]", className)}>
      <div
        className="absolute top-[21rem] left-1/2 aspect-square w-[max(760px,120vw)] -translate-x-1/2 rounded-full bg-background sm:top-[22rem] [[data-theme=light]_&]:opacity-60"
        style={{ boxShadow: RIM_GLOW }}
      />
    </div>
  );
}
