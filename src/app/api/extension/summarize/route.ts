import { summarizeRequestSchema } from "@/lib/extension-contract";
import { extensionError, extensionJson, extensionPreflight, withExtensionAuth } from "@/server/extension-http";
import { toExtensionSummary } from "@/server/extension";
import { summarizeArticle, usageToday, type SummarizeFailureCode } from "@/server/summaries";

export const maxDuration = 60;

const SUMMARIZE_PER_MINUTE = 10;

const FAILURE_STATUS: Record<SummarizeFailureCode, number> = {
  quota_exceeded: 429,
  unsafe_url: 422,
  fetch_failed: 422,
  not_html: 422,
  no_text: 422,
  empty_summary: 422,
  ai_busy: 503,
  ai_unavailable: 503,
  not_configured: 503,
};

export const POST = withExtensionAuth({ scope: "summarize", perMinute: SUMMARIZE_PER_MINUTE }, async (request, principal) => {
  const parsed = summarizeRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return extensionError(request, 422, "invalid_request", issue ? `${issue.path.join(".") || "body"}: ${issue.message}` : "Invalid request body");
  }
  const { url, title, text } = parsed.data;
  const result = await summarizeArticle({
    userId: principal.userId,
    channel: "extension",
    apiKeyId: principal.apiKeyId,
    url,
    source: text ? { title: title ?? null, text } : undefined,
  });
  if (!result.ok) return extensionError(request, FAILURE_STATUS[result.code], result.code, result.error);
  const usage = await usageToday(principal.userId);
  return extensionJson(request, { summary: toExtensionSummary(result.summary), usage }, 201);
});

export const OPTIONS = extensionPreflight;

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
