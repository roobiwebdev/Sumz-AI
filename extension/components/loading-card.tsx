import { Check } from "lucide-react";
import type { LoadingStep } from "./use-summarizer";
import { Card } from "./ui";

const STEPS: { id: LoadingStep; label: string }[] = [
  { id: "reading", label: "Reading the page" },
  { id: "summarizing", label: "Writing three sentences" },
];

/**
 * SOURCE OF TRUTH KEYWORDS: LoadingCard, skeleton, loading steps, progress
 * WHAT:  Loading view: the two real steps (read the page, summarize) plus a skeleton of the result.
 * WHERE: extension/components/panel.tsx.
 */
export function LoadingCard({ step, title }: { step: LoadingStep; title: string | null }) {
  const current = STEPS.findIndex((s) => s.id === step);
  return (
    <Card>
      <p className="line-clamp-1 text-xs text-subtle">{title ?? "This page"}</p>
      <ol className="mt-3 space-y-2">
        {STEPS.map((s, index) => (
          <li key={s.id} className="flex items-center gap-2.5 text-sm">
            <StepDot state={index < current ? "done" : index === current ? "active" : "todo"} />
            <span className={index <= current ? "text-foreground" : "text-subtle"}>{s.label}</span>
          </li>
        ))}
      </ol>
      <div className="mt-5 space-y-4" aria-hidden>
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

function StepDot({ state }: { state: "done" | "active" | "todo" }) {
  if (state === "done") {
    return (
      <span className="inline-flex size-5 items-center justify-center rounded-full bg-success/15 text-success">
        <Check className="size-3" aria-hidden />
      </span>
    );
  }
  if (state === "active") return <span className="inline-block size-5 animate-spin rounded-full border-2 border-brand border-r-transparent" />;
  return <span className="inline-block size-5 rounded-full border border-border" />;
}
