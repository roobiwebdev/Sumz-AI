"use client";

import { ArrowRight, CircleCheck, Copy, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useDeferredValue, useMemo, useState, useTransition } from "react";
import { createLinkImportAction } from "@/app/app/import/actions";
import { FormAlert } from "@/components/auth/auth-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { previewLinkList, type LinkEntry } from "@/lib/import-input";
import type { ImportLimits } from "./import-composer";
import { QuotaNote } from "./quota-note";

const SHOWN_INVALID = 5;
const PLACEHOLDER = "https://example.com/first-article\nhttps://example.org/another-read, https://news.example/story";

/**
 * SOURCE OF TRUTH KEYWORDS: LinkForm, paste links, bulk links textarea, live preview, invalid lines, duplicate count
 * WHAT:  The Links tab: a textarea for up to IMPORT_MAX_ITEMS links with a live count of new, duplicate and
 *        invalid entries, the invalid ones listed with the reason, before anything is submitted.
 * WHY:   Users fix bad lines before an import exists; the server re-checks with the same parser.
 * WHERE: import-composer.tsx.
 */
export function LinkForm({ limits, known, disabled }: { limits: ImportLimits; known: ReadonlySet<string>; disabled: boolean }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const deferredText = useDeferredValue(text);
  const preview = useMemo(() => previewLinkList(deferredText, { maxItems: limits.maxItems, known }), [deferredText, limits.maxItems, known]);
  const invalid = preview.entries.filter((entry): entry is Extract<LinkEntry, { kind: "invalid" }> => entry.kind === "invalid");

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await createLinkImportAction(text);
      if (!result.ok) return setError(result.error);
      router.push(`/app/import/${result.id}`);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="import-links" className="text-sm font-medium text-foreground/90">
          Article links
        </label>
        <textarea
          id="import-links"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={PLACEHOLDER}
          rows={7}
          spellCheck={false}
          disabled={disabled || pending}
          aria-describedby="import-links-help import-links-preview"
          className="scrollbar-brand w-full resize-y rounded-2xl border border-border bg-background px-4 py-3 font-mono text-[13px] leading-relaxed text-foreground placeholder:text-subtle transition-colors focus:border-brand/70 focus:ring-4 focus:ring-brand/10 focus:outline-none disabled:opacity-60"
        />
        <p id="import-links-help" className="text-xs text-subtle">
          One per line, or separated by commas or spaces. Up to {limits.maxItems} links per import.
        </p>
      </div>

      <div id="import-links-preview" aria-live="polite" className="space-y-3">
        {preview.entries.length > 0 ? <PreviewCounts valid={preview.valid} duplicates={preview.duplicates} invalid={preview.invalid} /> : null}
        {invalid.length > 0 ? <InvalidList entries={invalid} /> : null}
        {preview.overLimit ? (
          <FormAlert>
            That&apos;s {preview.importable} links. An import can hold up to {limits.maxItems}; remove some first.
          </FormAlert>
        ) : (
          <QuotaNote newLinks={preview.valid} quotaLeft={limits.quotaLeft} />
        )}
      </div>

      {error ? <FormAlert>{error}</FormAlert> : null}

      <div className="flex flex-col-reverse items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-xs text-subtle">Each link is summarized in the background. You can leave this page.</p>
        <Button type="submit" disabled={disabled || pending || preview.valid === 0 || preview.overLimit} className="w-full sm:w-auto">
          {pending ? <Spinner className="size-4 border-on-brand border-r-transparent" /> : null}
          {preview.valid > 0 ? `Import ${preview.valid} ${preview.valid === 1 ? "link" : "links"}` : "Import links"}
          {pending ? null : <ArrowRight className="size-4" aria-hidden />}
        </Button>
      </div>
    </form>
  );
}

function PreviewCounts({ valid, duplicates, invalid }: { valid: number; duplicates: number; invalid: number }) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Preview">
      <li>
        <Badge tone="success" className="rounded-full px-2.5 py-1 text-xs">
          <CircleCheck className="size-3.5" aria-hidden />
          {valid} new
        </Badge>
      </li>
      <li>
        <Badge tone="neutral" className="rounded-full px-2.5 py-1 text-xs">
          <Copy className="size-3.5" aria-hidden />
          {duplicates} duplicate{duplicates === 1 ? "" : "s"}
        </Badge>
      </li>
      <li>
        <Badge tone="danger" className="rounded-full px-2.5 py-1 text-xs">
          <TriangleAlert className="size-3.5" aria-hidden />
          {invalid} invalid
        </Badge>
      </li>
    </ul>
  );
}

function InvalidList({ entries }: { entries: Extract<LinkEntry, { kind: "invalid" }>[] }) {
  return (
    <div className="rounded-2xl border border-danger/25 bg-danger/5 px-3.5 py-2.5">
      <p className="text-xs font-semibold text-danger">These entries will be skipped:</p>
      <ul className="mt-1.5 space-y-1">
        {entries.slice(0, SHOWN_INVALID).map((entry, index) => (
          <li key={`${entry.text}-${index}`} className="flex min-w-0 flex-col text-xs sm:flex-row sm:gap-2">
            <code className="truncate font-mono text-foreground/80">{entry.text}</code>
            <span className="shrink-0 text-subtle">{entry.reason}</span>
          </li>
        ))}
      </ul>
      {entries.length > SHOWN_INVALID ? <p className="mt-1 text-xs text-subtle">and {entries.length - SHOWN_INVALID} more</p> : null}
    </div>
  );
}
