"use client";

import { ArrowLeft, Ban, ExternalLink, Link2, RotateCcw, Rss } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useTransition } from "react";
import { cancelImportAction, retryFailedAction } from "@/app/app/import/actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { importDetailView, isImportActive, type ImportDetail, type ImportJobView } from "@/lib/import-view";
import { ImportItemRow } from "./import-item-row";
import { ImportProgressBar } from "./progress-bar";
import { StatusChip } from "./status-chip";
import { usePolled } from "./use-polled";

const timeFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

function detailActive(detail: ImportDetail): boolean {
  return isImportActive(detail.job);
}

/**
 * SOURCE OF TRUTH KEYWORDS: ImportDetailView, import detail page, import stats, cancel import, retry failed, item list
 * WHAT:  One import: header with source and status, stat tiles, an animated progress bar, cancel / retry
 *        buttons and every item with its status chip, error and summary. Polls every 2 s until finished.
 * WHY:   Imports run in the background; this page is where users watch them and act on failures.
 * WHERE: src/app/app/import/[id]/page.tsx.
 */
export function ImportDetailView({ initial }: { initial: ImportDetail }) {
  const url = `/api/imports/${initial.job.id}`;
  const [detail, setDetail] = usePolled({ url, schema: importDetailView, initial, isActive: detailActive });
  const [pending, startTransition] = useTransition();
  const { job, items } = detail;
  const active = isImportActive(job);
  const done = job.succeeded + job.failed + job.skipped;

  async function refresh() {
    const response = await fetch(url, { cache: "no-store" });
    const parsed = importDetailView.safeParse(response.ok ? await response.json() : null);
    if (parsed.success) setDetail(parsed.data);
  }

  function run(action: (id: string) => Promise<unknown>) {
    startTransition(async () => {
      await action(job.id);
      await refresh();
    });
  }

  return (
    <div className="space-y-8">
      <div>
        <Link href="/app/import" className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden />
          All imports
        </Link>
        <Header job={job} />
      </div>

      <section aria-label="Progress" className="rounded-3xl border border-border bg-surface/90 p-5 shadow-2xl shadow-black/40 backdrop-blur sm:p-7">
        <StatTiles job={job} />
        <div className="mt-6 space-y-2">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-medium">
              {done} of {job.total} done
            </span>
            <span className="font-display text-lg font-bold text-gradient-brand">{job.total > 0 ? Math.round((done / job.total) * 100) : 0}%</span>
          </div>
          <ImportProgressBar counts={job} active={active} size="lg" label="Import progress" />
          <p className="sr-only" aria-live="polite">
            {done} of {job.total} links done, {job.succeeded} summarized, {job.failed} failed.
          </p>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {pending ? <Spinner className="size-5 self-center" /> : null}
          {job.failed > 0 ? (
            <Button variant="outline" size="sm" disabled={pending} onClick={() => run(retryFailedAction)}>
              <RotateCcw className="size-4" aria-hidden />
              Retry {job.failed} failed
            </Button>
          ) : null}
          {active ? (
            <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(cancelImportAction)} className="hover:text-danger">
              <Ban className="size-4" aria-hidden />
              Cancel import
            </Button>
          ) : null}
        </div>
      </section>

      <section aria-labelledby="items-heading">
        <h2 id="items-heading" className="font-display text-lg font-bold">
          Links
        </h2>
        <ol className="mt-4 space-y-2">
          <AnimatePresence initial={false}>
            {items.map((item) => (
              <motion.li key={item.id} layout="position" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                <ImportItemRow item={item} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      </section>
    </div>
  );
}

function Header({ job }: { job: ImportJobView }) {
  const SourceIcon = job.sourceKind === "feed" ? Rss : Link2;
  return (
    <div className="mt-4 flex items-start gap-4">
      <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-surface-raised">
        <SourceIcon className="size-5 text-brand" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="min-w-0 font-display text-2xl font-bold tracking-tight break-words sm:text-3xl">{job.sourceLabel}</h1>
          <StatusChip status={job.status} scope="import" />
        </div>
        <p className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 text-sm text-subtle">
          <span>{job.sourceKind === "feed" ? "RSS feed" : "Pasted links"}</span>
          <span aria-hidden>·</span>
          <span>Started {timeFormat.format(new Date(job.createdAt))}</span>
          {job.feedUrl ? (
            <a href={job.feedUrl} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-1 text-accent-soft hover:underline">
              <span className="truncate">{new URL(job.feedUrl).hostname}</span>
              <ExternalLink className="size-3 shrink-0" aria-hidden />
            </a>
          ) : null}
        </p>
      </div>
    </div>
  );
}

function StatTiles({ job }: { job: ImportJobView }) {
  const remaining = job.total - job.succeeded - job.failed - job.skipped;
  const tiles = [
    { label: "Summarized", value: job.succeeded, tone: "text-success" },
    { label: "Failed", value: job.failed, tone: "text-danger" },
    { label: "Skipped", value: job.skipped, tone: "text-muted" },
    { label: "Remaining", value: remaining, tone: "text-brand" },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {tiles.map((tile) => (
        <div key={tile.label} className="rounded-2xl border border-border bg-background/50 px-4 py-3">
          <dt className="text-xs text-subtle">{tile.label}</dt>
          <dd className={`mt-0.5 font-display text-2xl font-bold tabular-nums ${tile.tone}`}>
            <motion.span key={tile.value} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="inline-block">
              {tile.value}
            </motion.span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
