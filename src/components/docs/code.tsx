"use client";

import { Check, Copy } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { useCopy } from "@/components/ui/copy-button";
import { cn } from "@/lib/cn";
import { highlightCode, type CodeLanguage } from "./highlight";

export type CodeSample = { label: string; language: CodeLanguage; code: string };

/*
 * The code surface stays dark in both themes, like Stripe's and Resend's docs. Light mode swaps the
 * private --code-* variables to the (dark) foreground token, so no hex value is needed.
 */
const CODE_SURFACE = cn(
  "[--code-bg:var(--color-surface)] [--code-fg:var(--color-foreground)]",
  "[html[data-theme=light]_&]:[--code-bg:var(--color-foreground)] [html[data-theme=light]_&]:[--code-fg:var(--color-background)]",
  "bg-[var(--code-bg)] text-[var(--code-fg)] border border-[color-mix(in_oklab,var(--code-fg)_12%,transparent)]",
);

const CODE_DIM = "text-[color-mix(in_oklab,var(--code-fg)_62%,transparent)]";

/**
 * SOURCE OF TRUTH KEYWORDS: CodeTabs, code panel, docs code sample, copy code, curl and JavaScript tabs, dark code surface
 * WHAT:  A dark code panel with a title bar and a copy button; with several samples it becomes an accessible tab
 *        list (cURL / JavaScript) that also moves with the arrow keys.
 * WHY:   Docs samples and the webhook payload viewer share one look, dark in both themes.
 * WHERE: /docs/api (src/components/docs/*), the delivery log on /app/developers.
 */
export function CodeTabs({ samples, title, bodyClassName }: { samples: CodeSample[]; title?: string; bodyClassName?: string }) {
  const [active, setActive] = useState(0);
  const baseId = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const sample = samples[active] ?? samples[0];
  if (!sample) return null;
  const tabbed = samples.length > 1;

  function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const next = (active + step + samples.length) % samples.length;
    setActive(next);
    tabs.current[next]?.focus();
  }

  return (
    <div className={cn("min-w-0 overflow-hidden rounded-2xl shadow-[0_24px_60px_-32px_color-mix(in_oklab,var(--color-background)_90%,transparent)]", CODE_SURFACE)}>
      <div className="flex min-h-11 items-center justify-between gap-2 border-b border-[color-mix(in_oklab,var(--code-fg)_10%,transparent)] bg-[color-mix(in_oklab,var(--code-fg)_4%,transparent)] px-2">
        {tabbed ? (
          <div role="tablist" aria-label={title ?? "Code samples"} onKeyDown={moveFocus} className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none]">
            {samples.map((entry, index) => (
              <button
                key={entry.label}
                ref={(node) => {
                  tabs.current[index] = node;
                }}
                type="button"
                role="tab"
                id={`${baseId}-tab-${index}`}
                aria-selected={index === active}
                aria-controls={`${baseId}-panel`}
                tabIndex={index === active ? 0 : -1}
                onClick={() => setActive(index)}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors",
                  index === active ? "bg-[color-mix(in_oklab,var(--code-fg)_12%,transparent)] text-[var(--code-fg)]" : cn(CODE_DIM, "hover:text-[var(--code-fg)]"),
                )}
              >
                {entry.label}
              </button>
            ))}
          </div>
        ) : (
          <span className={cn("truncate px-2 font-mono text-[11px] tracking-wider uppercase", CODE_DIM)}>{title ?? sample.label}</span>
        )}
        <CopyCode code={sample.code} />
      </div>
      <pre
        id={`${baseId}-panel`}
        role={tabbed ? "tabpanel" : undefined}
        aria-labelledby={tabbed ? `${baseId}-tab-${active}` : undefined}
        aria-label={tabbed ? undefined : (title ?? sample.label)}
        tabIndex={0}
        className={cn("scrollbar-brand overflow-auto p-4 font-mono text-[12.5px] leading-relaxed", bodyClassName)}
      >
        <code>{highlightCode(sample.code, sample.language)}</code>
      </pre>
    </div>
  );
}

function CopyCode({ code }: { code: string }) {
  const { copied, copy } = useCopy();
  return (
    <button
      type="button"
      aria-label={copied ? "Copied" : "Copy code"}
      title={copied ? "Copied" : "Copy code"}
      onClick={() => copy(code)}
      className={cn(
        "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs transition-colors hover:bg-[color-mix(in_oklab,var(--code-fg)_10%,transparent)] hover:text-[var(--code-fg)]",
        CODE_DIM,
      )}
    >
      {copied ? <Check className="size-3.5 text-success" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
      <span className="hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}
