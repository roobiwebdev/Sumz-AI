"use client";

import { Check, Copy } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/cn";
import { highlightCode, type CodeLanguage } from "./highlight";

export type CodeSample = { label: string; language: CodeLanguage; code: string };

/**
 * SOURCE OF TRUTH KEYWORDS: CodeTabs, CodeBlock, docs code sample, copy code, curl and JavaScript tabs
 * WHAT:  A dark code panel with a copy button; with several samples it becomes an accessible tab list
 *        (e.g. cURL / JavaScript).
 * WHERE: /docs/api.
 */
export function CodeTabs({ samples, title }: { samples: CodeSample[]; title?: string }) {
  const [active, setActive] = useState(0);
  const baseId = useId();
  const sample = samples[active] ?? samples[0];
  if (!sample) return null;
  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-background shadow-[0_20px_60px_-30px_rgba(0,0,0,0.9)]">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-surface/80 px-2 py-1.5">
        <div role="tablist" aria-label={title ?? "Code samples"} className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none]">
          {title && samples.length === 1 ? <span className="px-2 text-xs font-medium text-subtle">{title}</span> : null}
          {samples.length > 1
            ? samples.map((s, i) => (
                <button
                  key={s.label}
                  type="button"
                  role="tab"
                  id={`${baseId}-tab-${i}`}
                  aria-selected={i === active}
                  aria-controls={`${baseId}-panel`}
                  onClick={() => setActive(i)}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors",
                    i === active ? "bg-surface-raised text-foreground ring-1 ring-border-strong" : "text-subtle hover:text-foreground",
                  )}
                >
                  {s.label}
                </button>
              ))
            : null}
        </div>
        <CopyCode code={sample.code} />
      </div>
      <pre
        id={`${baseId}-panel`}
        role={samples.length > 1 ? "tabpanel" : undefined}
        aria-labelledby={samples.length > 1 ? `${baseId}-tab-${active}` : undefined}
        tabIndex={0}
        className="scrollbar-brand overflow-x-auto p-4 font-mono text-[12.5px] leading-relaxed text-foreground/90"
      >
        <code>{highlightCode(sample.code, sample.language)}</code>
      </pre>
    </div>
  );
}

function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={copied ? "Copied" : "Copy code"}
      onClick={async () => {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }}
      className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-surface-raised hover:text-foreground"
    >
      {copied ? <Check className="size-3.5 text-success" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
    </button>
  );
}
