import { Check } from "lucide-react";
import type { LoadingStep } from "./use-summarizer";
import { Card, MonoLabel } from "./ui";

const STEPS: { id: LoadingStep; label: string }[] = [
  { id: "reading", label: "Reading the page" },
  { id: "summarizing", label: "Writing three sentences" },
];

type StepState = "done" | "active" | "todo";

const STEP_TEXT: Record<StepState, string> = {
  done: "text-muted",
  active: "text-foreground font-medium",
  todo: "text-muted",
};

/**
 * SOURCE OF TRUTH KEYWORDS: LoadingCard, skeleton, loading steps, step indicator, progress
 * WHAT:  Loading view: the two real steps (read the page, summarize) as a numbered indicator, plus a skeleton
 *        of the three labelled sentences.
 * WHERE: extension/components/panel.tsx.
 */
export function LoadingCard({ step, title }: { step: LoadingStep; title: string | null }) {
  const current = STEPS.findIndex((s) => s.id === step);
  return (
    <Card>
      <MonoLabel>Summarizing</MonoLabel>
      <p className="mt-1 line-clamp-1 text-sm font-semibold">{title ?? "This page"}</p>
      <ol className="mt-4 space-y-1.5">
        {STEPS.map((s, index) => {
          const state: StepState = index < current ? "done" : index === current ? "active" : "todo";
          return (
            <li key={s.id} className={`flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm ${state === "active" ? "bg-brand/8" : ""}`} aria-current={state === "active" ? "step" : undefined}>
              <StepDot state={state} number={index + 1} />
              <span className={STEP_TEXT[state]}>{s.label}</span>
              {state === "done" ? <span className="sr-only">(done)</span> : null}
            </li>
          );
        })}
      </ol>
      <div className="mt-4 space-y-4 border-t border-border pt-4" aria-hidden>
        {[0, 1, 2].map((row) => (
          <div key={row} className="space-y-2">
            <div className="h-2.5 w-20 animate-pulse rounded-full bg-brand/25" />
            <div className="h-3 w-full animate-pulse rounded-full bg-surface-raised" />
            <div className="h-3 w-4/5 animate-pulse rounded-full bg-surface-raised" />
          </div>
        ))}
      </div>
    </Card>
  );
}

function StepDot({ state, number }: { state: StepState; number: number }) {
  if (state === "done") {
    return (
      <span className="inline-flex size-6 items-center justify-center rounded-full bg-success/15 text-success">
        <Check className="size-3.5" aria-hidden />
      </span>
    );
  }
  if (state === "active") {
    return <span aria-hidden className="inline-block size-6 animate-spin rounded-full border-2 border-brand border-r-transparent" />;
  }
  return (
    <span aria-hidden className="inline-flex size-6 items-center justify-center rounded-full border border-border-strong font-mono text-[11px] text-muted">
      {number}
    </span>
  );
}
