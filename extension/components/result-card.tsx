import { ArrowLeft, Check, Copy, ExternalLink } from "lucide-react";
import { useState } from "react";
import { appLinks } from "../lib/config";
import type { ExtensionSummary } from "../lib/contract";
import type { SummarySource } from "./use-summarizer";
import { Badge, Button, Card, hostOf } from "./ui";

const COPIED_MS = 1_600;

const SOURCE_BADGE: Record<SummarySource, { label: string; title: string }> = {
  page: { label: "Read from page", title: "Read from the page you're viewing" },
  server: { label: "Fetched by Sumz", title: "Fetched by Sumz from the link" },
  library: { label: "From library", title: "From your library" },
};

/**
 * SOURCE OF TRUTH KEYWORDS: ResultCard, summary result, labelled sentences, copy summary, Open in Sumz
 * WHAT:  Shows a summary as its three labelled sentences in a glow card, with Copy and Open in Sumz.
 * WHERE: extension/components/panel.tsx.
 */
export function ResultCard({ summary, source, onBack }: { summary: ExtensionSummary; source: SummarySource; onBack: () => void }) {
  const [copied, setCopied] = useState(false);
  const host = hostOf(summary.url);

  async function copy() {
    const text = [summary.title, ...summary.sections.map((s) => `${s.label}: ${s.text}`), summary.url].filter(Boolean).join("\n\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), COPIED_MS);
  }

  return (
    <Card tone="glow">
      <button type="button" onClick={onBack} className="-ml-1 inline-flex items-center gap-1 rounded-lg px-1 py-0.5 text-xs text-muted transition-colors hover:text-foreground">
        <ArrowLeft className="size-3.5" aria-hidden /> Back
      </button>
      <h2 className="mt-2 line-clamp-3 font-display text-lg leading-snug font-bold tracking-tight">{summary.title ?? host}</h2>
      <div className="mt-1.5 flex min-w-0 items-center gap-2">
        <a href={summary.url} target="_blank" rel="noreferrer" className="min-w-0 truncate text-xs text-muted hover:text-foreground">
          {host}
        </a>
        <Badge tone={source === "library" ? "neutral" : "brand"} title={SOURCE_BADGE[source].title} className="shrink-0">
          {SOURCE_BADGE[source].label}
        </Badge>
      </div>
      <dl className="mt-4 space-y-3.5 border-t border-border pt-4">
        {summary.sections.map((section) => (
          <div key={`${section.label}-${section.text.slice(0, 12)}`}>
            <dt className="font-mono text-[11px] tracking-wider text-brand uppercase">{section.label}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-foreground">{section.text}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={copy} aria-live="polite">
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
