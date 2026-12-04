import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { ImportJobRow } from "@/db/schema";
import type { ImportDetail, ImportJobView } from "@/lib/import-view";

const LIST_LIMIT = 20;

/**
 * SOURCE OF TRUTH KEYWORDS: listImports, getImportDetail, ImportJobView, ImportItemView, import polling payload
 * WHAT:  Read models for the import pages and their polling route: recent imports, and one import with its
 *        items (joined to the summary's title and text). Dates are ISO strings so the same shape works as JSON.
 * WHY:   The server page and the 2-second poll return identical data, so the client never reconciles two shapes.
 *        Every query filters by the owner's userId.
 * WHERE: src/app/app/import/*, src/app/api/imports/*.
 */
export async function listImports(userId: string): Promise<ImportJobView[]> {
  const rows = await db
    .select()
    .from(schema.importJob)
    .where(eq(schema.importJob.userId, userId))
    .orderBy(desc(schema.importJob.createdAt))
    .limit(LIST_LIMIT);
  return rows.map(toJobView);
}

export async function getImportDetail(userId: string, importId: string): Promise<ImportDetail | null> {
  const [job] = await db
    .select()
    .from(schema.importJob)
    .where(and(eq(schema.importJob.id, importId), eq(schema.importJob.userId, userId)));
  if (!job) return null;
  const items = await db
    .select({
      id: schema.importItem.id,
      url: schema.importItem.url,
      position: schema.importItem.position,
      status: schema.importItem.status,
      attempts: schema.importItem.attempts,
      summaryId: schema.importItem.summaryId,
      summaryTitle: schema.summary.title,
      summaryContent: schema.summary.content,
      errorCode: schema.importItem.errorCode,
      errorMessage: schema.importItem.errorMessage,
    })
    .from(schema.importItem)
    .leftJoin(schema.summary, eq(schema.summary.id, schema.importItem.summaryId))
    .where(and(eq(schema.importItem.jobId, importId), eq(schema.importItem.userId, userId)))
    .orderBy(asc(schema.importItem.position));
  return { job: toJobView(job), items };
}

function toJobView(row: ImportJobRow): ImportJobView {
  return {
    id: row.id,
    sourceKind: row.sourceKind,
    sourceLabel: row.sourceLabel,
    feedUrl: row.feedUrl,
    status: row.status,
    total: row.total,
    succeeded: row.succeeded,
    failed: row.failed,
    skipped: row.skipped,
    createdAt: row.createdAt.toISOString(),
    completedAt: row.completedAt?.toISOString() ?? null,
  };
}
