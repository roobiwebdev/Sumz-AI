import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Tone = "neutral" | "active" | "danger";

const tones: Record<Tone, string> = {
  neutral: "border-border text-subtle hover:border-border-strong hover:text-foreground",
  active: "border-brand/50 bg-brand/10 text-brand hover:bg-brand/15",
  danger: "border-border text-subtle hover:border-danger/50 hover:text-danger",
};

/**
 * SOURCE OF TRUTH KEYWORDS: IconButton, round icon button, toolbar button, share icon, delete icon
 * WHAT:  A round, bordered, icon-only button with a required accessible label.
 * WHY:   Library rows and cards line up several icon actions; one component keeps size, focus and tone
 *        identical. `cn` doesn't merge conflicting classes, so tones are variants, not overrides.
 * WHERE: CopyButton, src/components/app/library-list.tsx, src/components/app/summary-card.tsx.
 */
export function IconButton({ label, tone = "neutral", className, ...props }: ComponentProps<"button"> & { label: string; tone?: Tone }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors", tones[tone], className)}
      {...props}
    />
  );
}
