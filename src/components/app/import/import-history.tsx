"use client";

import { ChevronRight, Inbox, Link2, Rss } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { importListView, isImportActive, type ImportJobView } from "@/lib/import-view";
import { ImportProgressBar } from "./progress-bar";
import { StatusChip } from "./status-chip";
import { usePolled } from "./use-polled";

const timeFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

function anyActive(data: { imports: ImportJobView[] }): boolean {
  return data.imports.some(isImportActive);
}

/**
 * SOURCE OF TRUTH KEYWORDS: ImportHistory, past imports, import list, import progress cards
 * WHAT:  The user's recent imports as cards with source, status, progress bar and counts, each linking to
 *        its detail page. Polls while any import is still running.
 * WHY:   Users come back to check on an import; the list shows live progress without opening each one.
 * WHERE: src/app/app/import/page.tsx.
 */
export function ImportHistory({ initial }: { initial: ImportJobView[] }) {
  const [data] = usePolled({ url: "/api/imports", schema: importListView, initial: { imports: initial }, isActive: anyActive });
  return (
    <section aria-labelledby="imports-heading" className="space-y-4">
      <CardHeader
        title={<span id="imports-heading">Past imports</span>}
        action={<span className="font-mono text-[11px] tracking-wider text-subtle uppercase">{data.imports.length} shown</span>}
      />
      {data.imports.length === 0 ? (
        <EmptyState icon={Inbox} title="No imports yet" description="Paste a list of links or a feed above to summarize them in the background." />
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {data.imports.map((job, index) => (
            <motion.li
              key={job.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(index, 8) * 0.03, duration: 0.25 }}
              className="min-w-0"
            >
              <ImportCard job={job} />
            </motion.li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ImportCard({ job }: { job: ImportJobView }) {
  const done = job.succeeded + job.failed + job.skipped;
  const SourceIcon = job.sourceKind === "feed" ? Rss : Link2;
  return (
    <Link
      href={`/app/import/${job.id}`}
      className="group flex h-full flex-col gap-4 rounded-2xl card-surface p-4 transition-colors hover:border-border-strong sm:p-5"
    >
      <span className="flex min-w-0 items-start gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-raised text-brand">
          <SourceIcon className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{job.sourceLabel}</span>
          <span className="mt-0.5 block text-xs text-subtle">
            {job.sourceKind === "feed" ? "RSS feed" : "Pasted links"} · {timeFormat.format(new Date(job.createdAt))}
          </span>
        </span>
        <StatusChip status={job.status} scope="import" />
      </span>
      <span className="space-y-2">
        <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs">
          <span className="text-muted">
            <span className="font-semibold text-foreground tabular-nums">{done}</span>/{job.total} done
          </span>
          <span className="flex gap-3">
            <span className="text-success">{job.succeeded} summarized</span>
            {job.failed > 0 ? <span className="text-danger">{job.failed} failed</span> : null}
            {job.skipped > 0 ? <span className="text-subtle">{job.skipped} skipped</span> : null}
          </span>
        </span>
        <ImportProgressBar counts={job} active={isImportActive(job)} label={`${job.sourceLabel} progress`} />
      </span>
      <span className="mt-auto flex items-center gap-1 text-xs font-semibold text-muted transition-colors group-hover:text-foreground">
        View details
        <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
    </Link>
  );
}
