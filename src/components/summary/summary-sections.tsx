import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { splitSummary } from "@/lib/summary-sections";

/**
 * SOURCE OF TRUTH KEYWORDS: SummarySections, labelled summary, Main point, Key facts, Why it matters, summary body
 * WHAT:  A stored summary rendered as numbered, labelled sentences.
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
    <ol className={cn("space-y-5", className)}>
      {splitSummary(content).map((section, index) => (
        <li key={section.label + index} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4">
          <span
            aria-hidden
            className="mt-0.5 inline-flex size-7 items-center justify-center rounded-full bg-brand/10 text-xs font-bold text-brand ring-1 ring-brand/30"
          >
            {index + 1}
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-subtle uppercase">{section.label}</p>
            <div className={cn("mt-1 leading-relaxed text-pretty text-foreground/90", textClassName)}>{renderText(section.text)}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}
