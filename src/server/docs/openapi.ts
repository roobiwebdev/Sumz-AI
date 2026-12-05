import "server-only";
import type { Document } from "fumadocs-openapi";
import { createOpenAPI } from "fumadocs-openapi/server";
import { buildOpenApiDocument } from "@/server/api/openapi";
import { serverEnv } from "@/server/env";
import { API_REFERENCE_DIR, API_REFERENCE_PAGES, codeSamplesFor, responseExampleFor } from "./api-reference";

const SCHEMA_ID = "sumz";

function isOpenApiDocument(value: unknown): value is Document {
  return typeof value === "object" && value !== null && "openapi" in value && typeof value.openapi === "string" && "info" in value;
}

function docsOpenApiDocument(): Document {
  const baseUrl = serverEnv.BETTER_AUTH_URL;
  const document = buildOpenApiDocument(baseUrl, { codeSamples: codeSamplesFor(baseUrl), responseExample: responseExampleFor });
  if (!isOpenApiDocument(document)) throw new Error("buildOpenApiDocument() did not return an OpenAPI document");
  return document;
}

/**
 * SOURCE OF TRUTH KEYWORDS: docsOpenApi, createOpenAPI, fumadocs-openapi server, API reference source, openapi input function
 * WHAT:  The Fumadocs OpenAPI server for /docs, fed by buildOpenApiDocument() in-process (an input function, no
 *        generated file), with the hand-written samples attached as x-codeSamples and sample responses.
 * WHY:   The reference pages render the same document /api/v1/openapi.json serves, built from the Zod schemas the
 *        routes validate with, so nothing drifts. The builder is server-only (env, db enums), which is fine here:
 *        every docs page renders on the server, so no build-time export script is needed.
 * WHERE: src/lib/source.ts (virtual pages), src/server/docs/llms.ts.
 */
export const docsOpenApi = createOpenAPI({ input: { [SCHEMA_ID]: docsOpenApiDocument } });

/**
 * SOURCE OF TRUTH KEYWORDS: apiReferenceSource, openapi staticSource, virtual API pages, per custom pages
 * WHAT:  One virtual docs page per row of API_REFERENCE_PAGES under content/docs/api-reference (webhooks are
 *        documented by hand in content/docs/webhooks instead).
 * WHERE: src/lib/source.ts.
 */
export function apiReferenceSource() {
  return docsOpenApi.staticSource({
    baseDir: API_REFERENCE_DIR,
    per: "custom",
    toPages(builder) {
      for (const page of API_REFERENCE_PAGES) {
        const operation = builder.fromExtractedOperation({ path: page.path, method: page.method });
        if (!operation) throw new Error(`OpenAPI operation ${page.method.toUpperCase()} ${page.path} is missing`);
        builder.create({
          type: "operation",
          schemaId: builder.id,
          path: page.slug,
          info: { title: operation.displayName, description: operation.operation.description },
          item: { path: page.path, method: page.method },
        });
      }
    },
  });
}
