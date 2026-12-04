import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { splitSummary } from "@/lib/summary-sections";

/**
 * SOURCE OF TRUTH KEYWORDS: SummarySections, labelled summary, Main point, Key facts, Why it matters, summary body
 * WHAT:  A stored summary rendered as labelled sentences with a brand rule down the left.
 * WHY:   The library and the public share page must read the same way. `renderText` lets the library
 *        type out a fresh summary while the share page renders plain server HTML.
 * WHERE: src/components/app/summary-card.tsx, src/app/s/[slug]/page.tsx.
 */
export function SummarySections({
  content,
  className,
  textClassName,
  renderText = (text) => text,
}: {
  content: string;
  className?: string;
  textClassName?: string;
  renderText?: (text: string) => ReactNode;
}) {
  return (
    <ol className={cn("space-y-6", className)}>
      {splitSummary(content).map((section, index) => (
        <li key={section.label + index} className="relative pl-5">
          <span aria-hidden className={cn("absolute top-0.5 bottom-0.5 left-0 w-0.5 rounded-full", index === 0 ? "bg-brand" : "bg-border-strong")} />
          <p className="font-mono text-[11px] font-medium tracking-wider text-brand uppercase">{section.label}</p>
          <div className={cn("mt-1.5 leading-relaxed text-pretty text-foreground", textClassName)}>{renderText(section.text)}</div>
        </li>
      ))}
    </ol>
  );
}
