import "server-only";
import type { CodeSample } from "../code";
import {
  apiExamples,
  AUTH_HEADER,
  IDEMPOTENCY_HEADERS,
  rateLimitedResponse,
  SAMPLE_ERROR,
  SAMPLE_EVENT,
  SAMPLE_SIGNATURE_HEADERS,
  VERIFY_SNIPPET,
  VERIFY_SNIPPET_PYTHON,
} from "../examples";
import { docsFacts } from "./facts";

export type DocsSampleGroup = { title: string; samples: CodeSample[] };

function json(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

/**
 * SOURCE OF TRUTH KEYWORDS: docsSamples, sample registry, docs code samples, Sample component data, verify snippets
 * WHAT:  Every code sample the MDX guides can show by name, from examples.ts and the live base URL and limits.
 * WHY:   MDX pages reference `<Sample name="quickstart" />`, so a sample is written once and stays in step with
 *        the API reference, the landing page and the integration prompt.
 * WHERE: src/components/docs/mdx/sample.tsx.
 */
export function docsSamples() {
  const facts = docsFacts();
  const api = apiExamples(facts.baseUrl);
  return {
    quickstart: { title: "Create your first summary", samples: api.quickstart },
    me: { title: "Check your account", samples: api.me },
    list: { title: "Page through every summary", samples: api.list },
    authHeader: { title: "Request header", samples: [{ label: "Header", language: "http", code: AUTH_HEADER }] },
    error: { title: "Error · 422", samples: [{ label: "Error", language: "json", code: json(SAMPLE_ERROR) }] },
    rateLimited: { title: "Response · 429", samples: [{ label: "429", language: "http", code: rateLimitedResponse(facts.ratePerMinute) }] },
    idempotency: { title: "Request and replay headers", samples: [{ label: "Headers", language: "http", code: IDEMPOTENCY_HEADERS }] },
    event: { title: "POST body", samples: [{ label: "Event", language: "json", code: json(SAMPLE_EVENT) }] },
    signatureHeaders: { title: "Request headers", samples: [{ label: "Headers", language: "http", code: SAMPLE_SIGNATURE_HEADERS }] },
    verify: {
      title: "Verify Sumz-Signature",
      samples: [
        { label: "Node.js (Express)", language: "js", code: VERIFY_SNIPPET },
        { label: "Python (Flask)", language: "python", code: VERIFY_SNIPPET_PYTHON },
      ],
    },
  } satisfies Record<string, DocsSampleGroup>;
}

export type DocsSampleName = keyof ReturnType<typeof docsSamples>;

export function isDocsSampleName(value: string): value is DocsSampleName {
  return Object.hasOwn(docsSamples(), value);
}
