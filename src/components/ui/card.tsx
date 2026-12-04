import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type CardTone = "plain" | "glow";

const tones: Record<CardTone, string> = {
  plain: "card-surface",
  glow: "glow-card",
};

/**
 * SOURCE OF TRUTH KEYWORDS: Card, GlowCard, panel, surface, rounded card, InsightX card
 * WHAT:  The rounded surface every app panel sits on; `tone="glow"` adds the warm corner glow.
 * WHY:   One card look across library, chat, import, developers and admin, in both themes.
 * WHERE: All app pages and the landing product sections.
 */
export function Card({ tone = "plain", className, ...props }: ComponentProps<"div"> & { tone?: CardTone }) {
  return <div className={cn("rounded-3xl", tones[tone], className)} {...props} />;
}

export function CardHeader({ title, action, className }: { title: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <h2 className="font-display text-lg font-bold tracking-tight">{title}</h2>
      {action}
    </div>
  );
}
