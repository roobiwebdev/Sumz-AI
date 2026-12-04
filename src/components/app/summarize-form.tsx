"use client";

import { ArrowUp, Link2 } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { FormAlert } from "@/components/auth/auth-card";
import { Spinner } from "@/components/ui/spinner";

/**
 * SOURCE OF TRUTH KEYWORDS: SummarizeForm, url input, summarize button, daily quota bar, summaries left
 * WHAT:  The link box, the remaining-quota bar and the form's error or setup notice.
 * WHY:   Kept apart from the library so the page reads as input, result, library.
 * WHERE: src/components/app/summarizer.tsx.
 */
export function SummarizeForm({
  pending,
  configured,
  error,
  remaining,
  limit,
  onSubmit,
}: {
  pending: boolean;
  configured: boolean;
  error: string | null;
  remaining: number;
  limit: number;
  onSubmit: (url: string, reset: () => void) => void;
}) {
  const [url, setUrl] = useState("");

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!url.trim() || pending) return;
    onSubmit(url, () => setUrl(""));
  }

  return (
    <div>
      <form onSubmit={submit} className="group relative">
        <Link2 className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-subtle" />
        <input
          type="url"
          inputMode="url"
          required
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com/an-article-worth-reading"
          aria-label="Article URL"
          disabled={!configured}
          className="h-14 w-full rounded-2xl border border-border-strong bg-surface pr-16 pl-12 text-base text-foreground shadow-xl shadow-black/40 transition-colors placeholder:text-subtle focus:border-brand/70 focus:ring-4 focus:ring-brand/10 focus:outline-none disabled:opacity-60 sm:text-sm"
        />
        <button
          type="submit"
          aria-label="Summarize"
          disabled={pending || !url.trim() || !configured}
          className="absolute top-1/2 right-2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-xl bg-brand-gradient text-background transition-all hover:brightness-110 disabled:opacity-40"
        >
          {pending ? <Spinner className="size-4 border-background border-r-transparent" /> : <ArrowUp className="size-5" />}
        </button>
      </form>
      <div className="mt-3 flex items-center justify-between gap-4 text-xs text-subtle">
        <span>
          {remaining} of {limit} summaries left today
        </span>
        <div className="h-1.5 w-28 overflow-hidden rounded-full bg-surface-raised">
          <motion.div className="h-full bg-brand-gradient" initial={false} animate={{ width: `${(remaining / limit) * 100}%` }} />
        </div>
      </div>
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
    </div>
  );
}
