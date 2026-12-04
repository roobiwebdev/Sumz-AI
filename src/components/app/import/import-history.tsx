"use client";

import { ChevronRight, Link2, Rss } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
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
    <section aria-labelledby="imports-heading">
      <div className="flex items-center justify-between">
        <h2 id="imports-heading" className="font-display text-lg font-bold">
          Past imports
        </h2>
        <span className="text-xs text-subtle">{data.imports.length} shown</span>
      </div>
      {data.imports.length === 0 ? (
        <div className="mt-4 rounded-3xl border border-dashed border-border px-6 py-12 text-center">
          <p className="font-medium">No imports yet</p>
          <p className="mt-1 text-sm text-subtle">Paste a list of links or a feed above to summarize them in the background.</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {data.imports.map((job, index) => (
            <motion.li key={job.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 8) * 0.03 }}>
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
      className="group flex items-center gap-4 rounded-2xl border border-border bg-surface px-4 py-3.5 transition-colors hover:border-border-strong"
    >
      <span className="hidden size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-raised sm:inline-flex">
        <SourceIcon className="size-4 text-brand" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 space-y-2">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-medium">{job.sourceLabel}</span>
          <StatusChip status={job.status} scope="import" />
        </span>
        <ImportProgressBar counts={job} active={isImportActive(job)} label={`${job.sourceLabel} progress`} />
        <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-subtle">
          <span>
            {done}/{job.total} done
          </span>
          <span className="text-success">{job.succeeded} summarized</span>
          {job.failed > 0 ? <span className="text-danger">{job.failed} failed</span> : null}
          {job.skipped > 0 ? <span>{job.skipped} skipped</span> : null}
          <span className="ml-auto">{timeFormat.format(new Date(job.createdAt))}</span>
        </span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}
