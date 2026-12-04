"use client";

import { ArrowRight, Copy, Rss, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createFeedImportAction, previewFeedAction } from "@/app/app/import/actions";
import { FormAlert } from "@/components/auth/auth-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { FeedPreview } from "@/server/imports/create";
import type { ImportLimits } from "./import-composer";
import { QuotaNote } from "./quota-note";

const COUNT_OPTIONS = [5, 10, 20, 50];
const DEFAULT_COUNT = 10;
const dateFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });

type LoadedFeed = Extract<FeedPreview, { ok: true }>;

/**
 * SOURCE OF TRUTH KEYWORDS: FeedForm, RSS import, Atom import, feed preview, newest N items, feed url
 * WHAT:  The RSS feed tab: a feed (or blog) URL and how many of the newest posts to import, a preview of
 *        those posts with already-imported ones marked, then one click to import them.
 * WHY:   Seeing the posts first avoids importing the wrong feed. The server fetches the feed again on
 *        import instead of trusting the previewed list.
 * WHERE: import-composer.tsx.
 */
export function FeedForm({ limits, disabled }: { limits: ImportLimits; disabled: boolean }) {
  const router = useRouter();
  const [feedUrl, setFeedUrl] = useState("");
  const [limit, setLimit] = useState(Math.min(DEFAULT_COUNT, limits.maxItems));
  const [feed, setFeed] = useState<LoadedFeed | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, startLoading] = useTransition();
  const [importing, startImport] = useTransition();
  const counts = COUNT_OPTIONS.filter((count) => count <= limits.maxItems);

  function resetPreview() {
    setFeed(null);
    setError(null);
  }

  function loadPreview(event: React.FormEvent) {
    event.preventDefault();
    resetPreview();
    startLoading(async () => {
      const result = await previewFeedAction({ feedUrl, limit });
      if (!result.ok) return setError(result.error);
      setFeed(result);
    });
  }

  function startFeedImport() {
    setError(null);
    startImport(async () => {
      const result = await createFeedImportAction({ feedUrl, limit });
      if (!result.ok) return setError(result.error);
      router.push(`/app/import/${result.id}`);
    });
  }

  const newCount = feed ? feed.entries.filter((entry) => !entry.duplicate).length : 0;

  return (
    <div className="space-y-4">
      <form onSubmit={loadPreview} className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end">
        <div className="min-w-0 space-y-1.5">
          <label htmlFor="import-feed-url" className="text-sm font-medium text-foreground/90">
            Feed or blog URL
          </label>
          <Input
            id="import-feed-url"
            type="url"
            inputMode="url"
            required
            value={feedUrl}
            onChange={(event) => {
              setFeedUrl(event.target.value);
              resetPreview();
            }}
            placeholder="https://blog.example/feed.xml"
            disabled={disabled}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="import-feed-count" className="text-sm font-medium text-foreground/90">
            Newest
          </label>
          <select
            id="import-feed-count"
            value={limit}
            onChange={(event) => {
              setLimit(Number(event.target.value));
              resetPreview();
            }}
            disabled={disabled}
            className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-brand/70 focus:ring-4 focus:ring-brand/10 focus:outline-none sm:w-32"
          >
            {counts.map((count) => (
              <option key={count} value={count}>
                {count} posts
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="outline" disabled={disabled || loading || !feedUrl.trim()} className="h-11">
          {loading ? <Spinner className="size-4" /> : <Search className="size-4" aria-hidden />}
          Preview
        </Button>
      </form>

      <div aria-live="polite" className="space-y-3">
        {error ? <FormAlert>{error}</FormAlert> : null}
        <AnimatePresence>{feed ? <FeedPreviewList feed={feed} /> : null}</AnimatePresence>
        {feed ? <QuotaNote newLinks={newCount} quotaLeft={limits.quotaLeft} /> : null}
      </div>

      {feed ? (
        <div className="flex justify-end">
          <Button onClick={startFeedImport} disabled={disabled || importing || newCount === 0} className="w-full sm:w-auto">
            {importing ? <Spinner className="size-4 border-on-brand border-r-transparent" /> : null}
            Import {newCount} new {newCount === 1 ? "post" : "posts"}
            {importing ? null : <ArrowRight className="size-4" aria-hidden />}
          </Button>
        </div>
      ) : (
        <p className="text-xs text-subtle">Works with RSS and Atom feeds, or a blog page that links to its feed.</p>
      )}
    </div>
  );
}

function FeedPreviewList({ feed }: { feed: LoadedFeed }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="overflow-hidden rounded-2xl border border-border bg-background"
    >
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand/12 text-brand">
          <Rss className="size-3.5" aria-hidden />
        </span>
        <p className="min-w-0 truncate text-sm font-semibold">{feed.title ?? new URL(feed.feedUrl).hostname}</p>
        <span className="ml-auto shrink-0 text-xs text-subtle">{feed.entries.length} posts</span>
      </div>
      <ol className="scrollbar-brand max-h-72 divide-y divide-border overflow-y-auto">
        {feed.entries.map((entry) => (
          <li key={entry.url} className="flex items-center gap-3 px-4 py-2.5">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm">{entry.title ?? entry.url}</span>
              <span className="block truncate text-xs text-subtle">
                {entry.publishedAt ? `${dateFormat.format(new Date(entry.publishedAt))} · ` : null}
                {new URL(entry.url).hostname}
              </span>
            </span>
            {entry.duplicate ? (
              <Badge tone="neutral" className="shrink-0 rounded-full">
                <Copy className="size-3" aria-hidden />
                In library
              </Badge>
            ) : null}
          </li>
        ))}
      </ol>
    </motion.div>
  );
}
