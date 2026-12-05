import "server-only";
import { structure } from "fumadocs-core/mdx-plugins/remark-structure";
import type { AdvancedIndex } from "fumadocs-core/search/server";
import { createFromSource } from "fumadocs-core/search/server";
import { source, type DocsPage } from "@/lib/source";
import { guideMarkdown } from "./llms";

async function searchIndex(page: DocsPage): Promise<AdvancedIndex> {
  const structuredData = page.type === "docs" ? structure(await guideMarkdown(page)) : page.data.structuredData;
  return { id: page.url, url: page.url, title: page.data.title ?? page.url, description: page.data.description, structuredData };
}

/**
 * SOURCE OF TRUTH KEYWORDS: docsSearch, Orama search, /api/search, search index, structured data, docs search
 * WHAT:  The built-in Fumadocs (Orama) search over every /docs page, served by GET /api/search.
 * WHY:   MDX pages are indexed from their rendered Markdown, so live values (limits, event names, samples) are
 *        searchable as text instead of as component placeholders; API pages use the OpenAPI structured data.
 * WHERE: src/app/api/search/route.ts.
 */
export const docsSearch = createFromSource(source, { buildIndex: searchIndex });
