import { Gauge } from "lucide-react";

/**
 * SOURCE OF TRUTH KEYWORDS: QuotaNote, over quota warning, daily limit, import preview warning
 * WHAT:  A one-line warning when an import holds more new links than the summaries left today.
 * WHY:   Imports stop at the daily cap (the rest become "over daily limit"), so say so before submit.
 * WHERE: link-form.tsx, feed-form.tsx.
 */
export function QuotaNote({ newLinks, quotaLeft }: { newLinks: number; quotaLeft: number }) {
  if (newLinks <= quotaLeft) return null;
  return (
    <p className="flex items-start gap-2.5 rounded-2xl border border-brand/30 bg-brand/8 px-3.5 py-2.5 text-xs leading-relaxed text-foreground">
      <Gauge className="mt-px size-4 shrink-0 text-brand" aria-hidden />
      {quotaLeft === 0
        ? "You have no summaries left today, so these links will be marked over the daily limit. The limit resets at midnight UTC."
        : `Only ${quotaLeft} of these ${newLinks} links fit in today's limit. The rest will be marked over the daily limit.`}
    </p>
  );
}
