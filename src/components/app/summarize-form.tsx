"use client";

import { ClipboardPaste, Link2, Sparkles, X } from "lucide-react";
import { motion } from "motion/react";
import { useRef } from "react";
import { FormAlert } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CommandKeyHint } from "@/components/ui/command-key-hint";
import { Kbd } from "@/components/ui/kbd";
import { Spinner } from "@/components/ui/spinner";

type ComposerProps = {
  url: string;
  onUrlChange: (url: string) => void;
  pending: boolean;
  configured: boolean;
  error: string | null;
  remaining: number;
  limit: number;
  onSubmit: (url: string) => void;
};

const COMPOSER_INPUT_ID = "summarize-url";

/**
 * SOURCE OF TRUTH KEYWORDS: SummarizeForm, summarize composer, url input, paste button, summarize button, daily quota bar
 * WHAT:  The glowing composer card: link box with paste/clear, the Summarize button, keyboard hints,
 *        the remaining-quota bar and the form's error or setup notice.
 * WHY:   Summarizing is the page's main action, so it gets the most prominent card. The link value is
 *        owned by Summarizer so a `?summarize=` link can fill it.
 * WHERE: src/components/app/summarizer.tsx.
 */
export function SummarizeForm({ url, onUrlChange, pending, configured, error, remaining, limit, onSubmit }: ComposerProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!url.trim() || pending) return;
    onSubmit(url.trim());
  }

  function fill(text: string) {
    onUrlChange(text);
    inputRef.current?.focus();
  }

  return (
    <Card tone="glow" className="p-5 transition-shadow duration-300 focus-within:shadow-ember sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <label htmlFor={COMPOSER_INPUT_ID} className="font-mono text-[11px] tracking-wider text-muted uppercase">
          Summarize an article
        </label>
        <p className="hidden items-center gap-1.5 text-xs text-subtle sm:flex">
          <Kbd>Enter</Kbd> to summarize <span aria-hidden>·</span> <CommandKeyHint /> from anywhere
        </p>
      </div>
      <form onSubmit={submit} className="mt-3 flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Link2 aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-subtle" />
          <input
            ref={inputRef}
            id={COMPOSER_INPUT_ID}
            type="url"
            inputMode="url"
            required
            autoComplete="off"
            value={url}
            onChange={(e) => onUrlChange(e.target.value)}
            placeholder="https://example.com/an-article-worth-reading"
            disabled={!configured}
            className="h-12 w-full rounded-xl border border-border-strong bg-background/60 pr-24 pl-12 text-base text-foreground transition-colors placeholder:text-subtle focus:border-brand focus:ring-4 focus:ring-brand/15 focus:outline-none disabled:opacity-60 sm:text-sm"
          />
          <div className="absolute top-1/2 right-2 -translate-y-1/2">
            {url ? <ClearButton onClear={() => fill("")} /> : <PasteButton disabled={!configured} onPaste={fill} />}
          </div>
        </div>
        <Button type="submit" size="lg" disabled={pending || !url.trim() || !configured} className="h-12 shrink-0">
          {pending ? <Spinner className="size-4 border-on-brand border-r-transparent" /> : <Sparkles aria-hidden className="size-4" />}
          {pending ? "Summarizing…" : "Summarize"}
        </Button>
      </form>
      <QuotaMeter remaining={remaining} limit={limit} />
      {!configured ? (
        <div className="mt-4">
          <FormAlert>The summarizer isn&apos;t connected yet. Add OPENAI_API_KEY to the server environment.</FormAlert>
        </div>
      ) : null}
      {error ? (
        <div className="mt-4">
          <FormAlert>{error}</FormAlert>
        </div>
      ) : null}
    </Card>
  );
}

const fieldButton =
  "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted transition-colors hover:bg-surface-raised hover:text-foreground disabled:opacity-50";

function PasteButton({ disabled, onPaste }: { disabled: boolean; onPaste: (text: string) => void }) {
  async function paste() {
    const text = await readClipboard();
    if (text) onPaste(text);
  }
  return (
    <button type="button" onClick={paste} disabled={disabled} className={fieldButton}>
      <ClipboardPaste aria-hidden className="size-3.5" />
      Paste
    </button>
  );
}

async function readClipboard(): Promise<string> {
  try {
    return (await navigator.clipboard.readText()).trim();
  } catch {
    return "";
  }
}

function ClearButton({ onClear }: { onClear: () => void }) {
  return (
    <button type="button" onClick={onClear} aria-label="Clear link" className={fieldButton}>
      <X aria-hidden className="size-3.5" />
      Clear
    </button>
  );
}

function QuotaMeter({ remaining, limit }: { remaining: number; limit: number }) {
  const share = limit > 0 ? remaining / limit : 0;
  return (
    <div className="mt-4 flex items-center gap-4 text-xs text-subtle">
      <span className="shrink-0 tabular-nums">
        <span className="font-medium text-foreground">{remaining}</span> of {limit} left today
      </span>
      <div
        role="meter"
        aria-label="Summaries left today"
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={remaining}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-raised sm:max-w-48"
      >
        <motion.div className="h-full rounded-full bg-brand-gradient" initial={false} animate={{ width: `${share * 100}%` }} />
      </div>
    </div>
  );
}
