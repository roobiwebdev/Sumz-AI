import { z } from "zod";
import { apiErrors } from "@/server/api/errors";
import { toSummaryObject } from "@/server/api/summaries";
import { withApiKey } from "@/server/api/with-api-key";
import { kickWorker } from "@/server/jobs/queue";
import { deleteSummary, getSummary } from "@/server/summaries";

export const dynamic = "force-dynamic";

const summaryId = z.uuid();

function parseId(raw: string): string {
  const parsed = summaryId.safeParse(raw);
  if (!parsed.success) throw apiErrors.notFound("summary");
  return parsed.data;
}

export const GET = withApiKey<{ id: string }>("GET /v1/summaries/:id", async (_request, { principal, params }) => {
  const summary = await getSummary(principal.userId, parseId(params.id));
  if (!summary) throw apiErrors.notFound("summary");
  return { status: 200, body: toSummaryObject(summary) };
});

export const DELETE = withApiKey<{ id: string }>("DELETE /v1/summaries/:id", async (_request, { principal, params }) => {
  const id = parseId(params.id);
  if (!(await deleteSummary(principal.userId, id))) throw apiErrors.notFound("summary");
  kickWorker();
  return { status: 200, body: { object: "summary", id, deleted: true } };
});
