import { ArrowLeft, Check, Copy, ExternalLink } from "lucide-react";
import { useState } from "react";
import { appLinks } from "../lib/config";
import type { ExtensionSummary } from "../lib/contract";
import type { SummarySource } from "./use-summarizer";
import { Button, Card, hostOf } from "./ui";

const COPIED_MS = 1_600;

const SOURCE_NOTE: Record<SummarySource, string> = {
  page: "Read from the page you're viewing",
  server: "Fetched by Sumz from the link",
  library: "From your library",
};

/**
 * SOURCE OF TRUTH KEYWORDS: ResultCard, summary result, labelled sentences, copy summary, Open in Sumz
 * WHAT:  Shows a summary as its three labelled sentences, with Copy and Open in Sumz.
 * WHERE: extension/components/panel.tsx.
 */
export function ResultCard({ summary, source, onBack }: { summary: ExtensionSummary; source: SummarySource; onBack: () => void }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const text = [summary.title, ...summary.sections.map((s) => `${s.label}: ${s.text}`), summary.url].filter(Boolean).join("\n\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), COPIED_MS);
  }

  return (
    <Card className="relative overflow-hidden">
      <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-brand-gradient" />
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-xs text-subtle hover:text-foreground">
        <ArrowLeft className="size-3.5" aria-hidden /> Back
      </button>
      <h2 className="mt-2 line-clamp-3 font-display text-lg leading-snug font-bold">{summary.title ?? hostOf(summary.url)}</h2>
      <a href={summary.url} target="_blank" rel="noreferrer" className="mt-0.5 block truncate text-xs text-subtle hover:text-muted">
        {hostOf(summary.url)}
      </a>
      <dl className="mt-4 space-y-3.5">
        {summary.sections.map((section) => (
          <div key={`${section.label}-${section.text.slice(0, 12)}`}>
            <dt className="text-[11px] font-semibold tracking-[0.14em] text-brand uppercase">{section.label}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-foreground/90">{section.text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-[11px] text-subtle">{SOURCE_NOTE[source]}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={copy}>
          {copied ? <Check className="size-4 text-success" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copied ? "Copied" : "Copy"}
        </Button>
        <Button onClick={() => void browser.tabs.create({ url: appLinks.library })}>
          <ExternalLink className="size-4" aria-hidden />
          Open in Sumz
        </Button>
      </div>
    </Card>
  );
}
