"use client";

import { createShikiHighlighter } from "fumadocs-core/highlight/shiki";
import { defaultShikiFactory } from "fumadocs-core/highlight/shiki/full";
import { createCodeUsageGeneratorRegistry } from "fumadocs-openapi/requests/generators";
import { createOpenAPIPage } from "fumadocs-openapi/ui";
import { CODE_THEMES } from "./mdx/code-themes";

/**
 * SOURCE OF TRUTH KEYWORDS: OpenAPIPage, API reference page, fumadocs-openapi UI, request samples, response schema
 * WHAT:  Renders one generated API reference page: parameters, body and response schemas, plus the request
 *        samples. Only our x-codeSamples (cURL + JavaScript from examples.ts) are shown, not the auto-generated ones.
 * WHY:   The try-it playground is off: it would put a live API key in the browser, which the docs tell readers
 *        never to do.
 * WHERE: src/app/docs/[[...slug]]/page.tsx.
 */
export const OpenAPIPage = createOpenAPIPage({
  codeUsages: createCodeUsageGeneratorRegistry(),
  highlighter: createShikiHighlighter(() => defaultShikiFactory.getOrInit(), { themes: CODE_THEMES, defaultColor: false }),
  playground: { enabled: false },
});
