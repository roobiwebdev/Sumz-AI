import "server-only";
import { llms } from "fumadocs-core/source/llms";
import { getMDXComponents } from "@/components/docs/mdx-components";
import { source, type DocsPage } from "@/lib/source";
import { serverEnv } from "@/server/env";
import { API_REFERENCE_PAGES } from "./api-reference";
import { apiExamples } from "@/components/docs/examples";

function fence(language: string, code: string): string {
  return `\`\`\`${language}\n${code}\n\`\`\``;
}

function apiReferenceMarkdown(page: Extract<DocsPage, { type: "openapi" }>): string {
  const entry = API_REFERENCE_PAGES.find((row) => row.slug === page.slugs.at(-1));
  if (!entry) return "";
  const samples = apiExamples(serverEnv.BETTER_AUTH_URL)[entry.examples];
  return [
    `\`${entry.method.toUpperCase()} ${serverEnv.BETTER_AUTH_URL}/api${entry.path}\``,
    "## Request",
    ...samples.map((sample) => fence(sample.language, sample.code)),
    `## Response (${entry.response.status})`,
    fence("json", JSON.stringify(entry.response.body, null, 2)),
    `Full schema: ${serverEnv.BETTER_AUTH_URL}/api/v1/openapi.json`,
  ].join("\n\n");
}

/**
 * SOURCE OF TRUTH KEYWORDS: guideMarkdown, processed Markdown, MDX to Markdown, Fact values in Markdown
 * WHAT:  An MDX page's processed Markdown with the Sumz components (Fact, Sample, EventTypes) rendered to text.
 * WHERE: pageMarkdown below, src/server/docs/search.ts (search index).
 */
export async function guideMarkdown(page: Extract<DocsPage, { type: "docs" }>): Promise<string> {
  const rendered = source.getPage(page.slugs, { props: { components: getMDXComponents() } });
  if (!rendered || rendered.type !== "docs") return "";
  return rendered.data.getText("processed");
}

async function pageMarkdown(page: DocsPage): Promise<string> {
  const body = page.type === "openapi" ? apiReferenceMarkdown(page) : await guideMarkdown(page);
  const description = page.data.description ? `${page.data.description}\n\n` : "";
  return `# ${page.data.title} (${page.url})\n\n${description}${body}`;
}

/**
 * SOURCE OF TRUTH KEYWORDS: docsLlms, llms.txt, llms-full.txt, page markdown, Copy Markdown, docs for AI agents
 * WHAT:  The docs as Markdown for AI agents: the /llms.txt index, /llms-full.txt and one .md file per page
 *        (MDX pages via their processed Markdown, API reference pages from the OpenAPI operation and samples).
 * WHY:   Agents and the "Copy Markdown" / "Open in ChatGPT/Claude" page actions read the same text as the page.
 * WHERE: src/app/llms.txt/route.ts, src/app/llms-full.txt/route.ts, src/app/llms.mdx/[[...path]]/route.ts.
 */
export const docsLlms = llms(source, { section: () => false, renderPage: pageMarkdown });
