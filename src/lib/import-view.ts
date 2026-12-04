import { z } from "zod";

export const IMPORT_JOB_STATUSES = ["queued", "running", "completed", "canceled"] as const;
export const IMPORT_ITEM_STATUSES = ["queued", "running", "succeeded", "failed", "skipped_duplicate", "over_quota", "canceled"] as const;

/**
 * SOURCE OF TRUTH KEYWORDS: importJobView, importItemView, importDetailView, ImportJobView, ImportItemView, import JSON shape
 * WHAT:  The JSON shape of an import and its items as the pages and the polling routes send it.
 * WHY:   The server types its read models with these, and the browser parses every poll response with the
 *        same schemas instead of trusting `response.json()`.
 * WHERE: src/server/imports/queries.ts, src/app/api/imports/*, src/components/app/import/*.
 */
export const importJobView = z.object({
  id: z.string(),
  sourceKind: z.enum(["urls", "feed"]),
  sourceLabel: z.string(),
  feedUrl: z.string().nullable(),
  status: z.enum(IMPORT_JOB_STATUSES),
  total: z.number(),
  succeeded: z.number(),
  failed: z.number(),
  skipped: z.number(),
  createdAt: z.string(),
  completedAt: z.string().nullable(),
});

export const importItemView = z.object({
  id: z.string(),
  url: z.string(),
  position: z.number(),
  status: z.enum(IMPORT_ITEM_STATUSES),
  attempts: z.number(),
  summaryId: z.string().nullable(),
  summaryTitle: z.string().nullable(),
  summaryContent: z.string().nullable(),
  errorCode: z.string().nullable(),
  errorMessage: z.string().nullable(),
});

export const importDetailView = z.object({ job: importJobView, items: z.array(importItemView) });
export const importListView = z.object({ imports: z.array(importJobView) });

export type ImportJobView = z.infer<typeof importJobView>;
export type ImportItemView = z.infer<typeof importItemView>;
export type ImportDetail = z.infer<typeof importDetailView>;

/**
 * SOURCE OF TRUTH KEYWORDS: isImportActive, import finished, terminal import, stop polling
 * WHAT:  True while an import still has work in progress.
 * WHY:   Pollers stop and the cancel button hides once this turns false.
 * WHERE: src/components/app/import/*.
 */
export function isImportActive(job: Pick<ImportJobView, "status">): boolean {
  return job.status === "queued" || job.status === "running";
}
