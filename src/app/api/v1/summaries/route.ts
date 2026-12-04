import { withIdempotency } from "@/server/api/idempotency";
import { parseInput, readJsonBody } from "@/server/api/input";
import { createSummaryRequest, listSummariesQuery } from "@/server/api/schemas";
import { listSummaryPage, summarizeFailureToApiError, toSummaryObject } from "@/server/api/summaries";
import { withApiKey } from "@/server/api/with-api-key";
import { summarizeArticle } from "@/server/summaries";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const POST = withApiKey("POST /v1/summaries", async (request, { principal, requestId }) => {
  const body = await readJsonBody(request);
  return withIdempotency(
    { apiKeyId: principal.apiKeyId, key: request.headers.get("idempotency-key"), fingerprint: { route: "POST /v1/summaries", body }, requestId },
    async () => {
      const { url } = parseInput(createSummaryRequest, body);
      const result = await summarizeArticle({ userId: principal.userId, channel: "api", apiKeyId: principal.apiKeyId, url });
      if (!result.ok) throw summarizeFailureToApiError(result.code, result.error);
      return { status: 201, body: toSummaryObject(result.summary) };
    },
  );
});

export const GET = withApiKey("GET /v1/summaries", async (request, { principal }) => {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const page = parseInput(listSummariesQuery, params);
  return { status: 200, body: await listSummaryPage(principal.userId, page) };
});
