import type { HttpMethods } from "fumadocs-openapi";
import { apiExamples, SAMPLE_DELETED, SAMPLE_LIST, SAMPLE_ME, SAMPLE_SUMMARY } from "@/components/docs/examples";
import type { OpenApiCodeSample } from "@/server/api/openapi";

type ExampleKey = keyof ReturnType<typeof apiExamples>;

export type ApiReferencePage = {
  slug: string;
  operationId: string;
  method: HttpMethods;
  path: string;
  examples: ExampleKey;
  response: { status: string; body: unknown };
};

/**
 * SOURCE OF TRUTH KEYWORDS: API_REFERENCE_PAGES, API reference pages, operation slugs, docs order, operationId map, sample responses
 * WHAT:  The API reference pages of /docs, in sidebar order: which OpenAPI operation each page shows, its slug,
 *        which apiExamples() samples it uses and the sample response for the Markdown copy.
 * WHY:   The generated pages, the code samples attached as x-codeSamples and the /llms*.txt output must agree
 *        on one list; a new endpoint is one row here plus its operation in src/server/api/openapi.ts.
 * WHERE: src/server/docs/openapi.ts, src/server/docs/llms.ts.
 */
export const API_REFERENCE_PAGES: ApiReferencePage[] = [
  { slug: "create-summary", operationId: "createSummary", method: "post", path: "/v1/summaries", examples: "create", response: { status: "201", body: SAMPLE_SUMMARY } },
  { slug: "list-summaries", operationId: "listSummaries", method: "get", path: "/v1/summaries", examples: "list", response: { status: "200", body: SAMPLE_LIST } },
  { slug: "retrieve-summary", operationId: "getSummary", method: "get", path: "/v1/summaries/{id}", examples: "retrieve", response: { status: "200", body: SAMPLE_SUMMARY } },
  { slug: "delete-summary", operationId: "deleteSummary", method: "delete", path: "/v1/summaries/{id}", examples: "remove", response: { status: "200", body: SAMPLE_DELETED } },
  { slug: "me", operationId: "getMe", method: "get", path: "/v1/me", examples: "me", response: { status: "200", body: SAMPLE_ME } },
];

export const API_REFERENCE_DIR = "api-reference";

/**
 * SOURCE OF TRUTH KEYWORDS: codeSamplesFor, x-codeSamples, cURL sample, JavaScript sample, API reference samples
 * WHAT:  The hand-written cURL and JavaScript samples (apiExamples) for one operation, as x-codeSamples entries.
 * WHY:   The reference pages show the same samples as the landing page and the integration prompt.
 * WHERE: src/server/docs/openapi.ts.
 */
export function codeSamplesFor(baseUrl: string): (operationId: string) => OpenApiCodeSample[] {
  const examples = apiExamples(baseUrl);
  return (operationId) => {
    const page = API_REFERENCE_PAGES.find((entry) => entry.operationId === operationId);
    if (!page) return [];
    return examples[page.examples].map((sample) => ({
      id: `${page.slug}-${sample.language}`,
      lang: sample.language,
      label: sample.label,
      source: sample.code,
    }));
  };
}

/**
 * SOURCE OF TRUTH KEYWORDS: responseExampleFor, sample response, API reference example response
 * WHAT:  The realistic sample response (examples.ts) for one operation, shown instead of schema placeholders.
 * WHERE: src/server/docs/openapi.ts.
 */
export function responseExampleFor(operationId: string): unknown {
  return API_REFERENCE_PAGES.find((entry) => entry.operationId === operationId)?.response.body;
}
