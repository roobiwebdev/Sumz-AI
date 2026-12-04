"use client";

import { useRef, type ReactNode } from "react";
import { useLoop } from "@/components/landing/film/frame";
import { cn } from "@/lib/cn";

/**
 * SOURCE OF TRUTH KEYWORDS: SceneStage, looping scene frame, visible-only clock, useLoop, feature scene area
 * WHAT:  The framed area a looping landing scene draws into; owns the scene's visibility-gated clock.
 * WHY:   Clocks only run while the scene is on screen, start on `settled` (a frame that shows everything)
 *        and hold it with reduced motion.
 * WHERE: Why Sumz preview card and the feature bento.
 */
export function SceneStage({
  duration,
  settled,
  className,
  children,
}: {
  duration: number;
  settled: number;
  className?: string;
  children: (t: number) => ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const t = useLoop(ref, duration, settled);
  return (
    <div ref={ref} aria-hidden className={cn("relative overflow-hidden", className)}>
      <div className="pointer-events-none absolute -top-20 left-1/2 h-40 w-72 -translate-x-1/2 rounded-full bg-brand/10 blur-3xl" />
      {children(t)}
    </div>
  );
}
