"use client";

import { ArrowLeft, Ban, CheckCircle2, ExternalLink, Link2, ListChecks, RotateCcw, Rss, SkipForward, XCircle } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useTransition } from "react";
import { cancelImportAction, retryFailedAction } from "@/app/app/import/actions";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Spinner } from "@/components/ui/spinner";
import { StatCard } from "@/components/ui/stat-card";
import { displayHost } from "@/lib/url";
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
 * WHAT:  One import: page header with source, status and cancel / retry buttons, stat cards, an animated
 *        progress bar and every item with its status badge, error and summary. Polls every 2 s until finished.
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
    <div className="space-y-6 lg:space-y-8">
      <div className="space-y-4">
        <Link href="/app/import" className="inline-flex items-center gap-1.5 rounded-lg text-sm text-muted transition-colors hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden />
          All imports
        </Link>
        <PageHeader
          title={<span className="break-words">{job.sourceLabel}</span>}
          description={<HeaderMeta job={job} />}
          actions={<ImportActions job={job} active={active} pending={pending} onRetry={() => run(retryFailedAction)} onCancel={() => run(cancelImportAction)} />}
        />
      </div>

      <StatTiles job={job} />

      <Card role="region" aria-label="Progress" className="p-5 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] tracking-wider text-subtle uppercase">Progress</p>
            <p className="mt-1 text-sm text-muted">
              <span className="font-semibold text-foreground tabular-nums">{done}</span> of {job.total} links done
            </p>
          </div>
          <span className="font-display text-4xl font-bold tracking-tight text-gradient-brand tabular-nums">{job.total > 0 ? Math.round((done / job.total) * 100) : 0}%</span>
        </div>
        <div className="mt-4">
          <ImportProgressBar counts={job} active={active} size="lg" label="Import progress" />
        </div>
        <ProgressLegend />
        <p className="sr-only" aria-live="polite">
          {done} of {job.total} links done, {job.succeeded} summarized, {job.failed} failed.
        </p>
      </Card>

      <section aria-labelledby="items-heading" className="space-y-4">
        <CardHeader title={<span id="items-heading">Links</span>} action={<span className="font-mono text-[11px] tracking-wider text-subtle uppercase">{items.length} items</span>} />
        <ol className="space-y-2">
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

type ImportActionsProps = { job: ImportJobView; active: boolean; pending: boolean; onRetry: () => void; onCancel: () => void };

function ImportActions({ job, active, pending, onRetry, onCancel }: ImportActionsProps) {
  return (
    <>
      {pending ? <Spinner className="size-5" /> : null}
      <StatusChip status={job.status} scope="import" className="h-9 px-3 text-xs" />
      {job.failed > 0 ? (
        <Button variant="outline" size="sm" disabled={pending} onClick={onRetry}>
          <RotateCcw className="size-4" aria-hidden />
          Retry {job.failed} failed
        </Button>
      ) : null}
      {active ? (
        <Button variant="danger" size="sm" disabled={pending} onClick={onCancel}>
          <Ban className="size-4" aria-hidden />
          Cancel import
        </Button>
      ) : null}
    </>
  );
}

function HeaderMeta({ job }: { job: ImportJobView }) {
  const SourceIcon = job.sourceKind === "feed" ? Rss : Link2;
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      <span className="inline-flex items-center gap-1.5">
        <SourceIcon className="size-4 text-brand" aria-hidden />
        {job.sourceKind === "feed" ? "RSS feed" : "Pasted links"}
      </span>
      <span aria-hidden>·</span>
      <span>Started {timeFormat.format(new Date(job.createdAt))}</span>
      {job.feedUrl ? (
        <a href={job.feedUrl} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-1 text-foreground underline decoration-brand/50 underline-offset-4 hover:decoration-brand">
          <span className="truncate">{displayHost(job.feedUrl)}</span>
          <ExternalLink className="size-3 shrink-0" aria-hidden />
        </a>
      ) : null}
    </span>
  );
}

function StatTiles({ job }: { job: ImportJobView }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <StatCard tone="glow" icon={CheckCircle2} label="Summarized" value={String(job.succeeded)} caption="Saved to your library" />
      <StatCard icon={XCircle} label="Failed" value={String(job.failed)} caption={job.failed > 0 ? "Retry them above" : "Nothing failed"} />
      <StatCard icon={SkipForward} label="Skipped" value={String(job.skipped)} caption="Duplicates, limit, canceled" />
      <StatCard icon={ListChecks} label="Total" value={String(job.total)} caption={`${job.total - job.succeeded - job.failed - job.skipped} still to go`} />
    </div>
  );
}

const LEGEND = [
  { label: "Summarized", className: "bg-brand-gradient" },
  { label: "Failed", className: "bg-danger" },
  { label: "Skipped", className: "bg-subtle/60" },
];

function ProgressLegend() {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-hidden>
      {LEGEND.map((entry) => (
        <li key={entry.label} className="inline-flex items-center gap-1.5">
          <span className={`size-2 rounded-full ${entry.className}`} />
          {entry.label}
        </li>
      ))}
    </ul>
  );
}
