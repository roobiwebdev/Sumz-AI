import "server-only";
import { docs } from "collections/server";
import { loader } from "fumadocs-core/source";
import { apiReferenceSource, docsOpenApi } from "@/server/docs/openapi";

/**
 * SOURCE OF TRUTH KEYWORDS: source, docs loader, page tree, fumadocs source, getPage, /docs pages
 * WHAT:  The Fumadocs source for /docs: the MDX pages in content/docs plus the virtual API reference pages
 *        generated from the OpenAPI document, merged into one page tree under /docs.
 * WHY:   The layout, pages, search index and /llms*.txt all read pages from this one loader.
 * WHERE: src/app/docs/*, src/app/api/search/route.ts, src/server/docs/llms.ts.
 */
export const source = loader(
  { docs: docs.toFumadocsSource(), openapi: await apiReferenceSource() },
  { baseUrl: "/docs", plugins: [docsOpenApi.loaderPlugin()] },
);

export type DocsPage = NonNullable<ReturnType<typeof source.getPage>>;
