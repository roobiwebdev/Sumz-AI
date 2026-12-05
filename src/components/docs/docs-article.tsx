import { DocsBody, DocsDescription, DocsPage, DocsTitle, MarkdownCopyButton, ViewOptionsPopover } from "fumadocs-ui/layouts/docs/page";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMDXComponents } from "@/components/docs/mdx-components";
import { OpenAPIPage } from "@/components/docs/openapi-page";
import { source, type DocsPage as DocsSourcePage } from "@/lib/source";

/**
 * SOURCE OF TRUTH KEYWORDS: DocsArticle, docs page render, MDX page, API reference page, page actions, Copy Markdown
 * WHAT:  Renders one /docs page by slug: an MDX guide with its TOC, or a generated API reference page, both under
 *        a title, description and the Copy Markdown / Open in ChatGPT-Claude actions.
 * WHY:   /docs and /docs/[...slug] are separate routes (so "/docs" is a typed route), sharing this renderer.
 * WHERE: src/app/docs/page.tsx, src/app/docs/[...slug]/page.tsx.
 */
export function DocsArticle({ slug }: { slug: string[] }) {
  const page = source.getPage(slug);
  if (!page) notFound();
  return page.type === "openapi" ? <ApiReferenceArticle page={page} /> : <GuideArticle page={page} />;
}

/**
 * SOURCE OF TRUTH KEYWORDS: docsMetadata, docs page title, docs description, generateMetadata
 * WHAT:  Page metadata for a /docs page by slug.
 * WHERE: src/app/docs/page.tsx, src/app/docs/[...slug]/page.tsx.
 */
export function docsMetadata(slug: string[]): Metadata {
  const page = source.getPage(slug);
  if (!page) notFound();
  return { title: `${page.data.title} · Docs`, description: page.data.description };
}

function PageHeading({ page, description }: { page: DocsSourcePage; description?: string }) {
  const markdownUrl = `${page.url}.md`;
  return (
    <>
      <DocsTitle className="font-display tracking-tight">{page.data.title}</DocsTitle>
      <DocsDescription className="mb-2">{description}</DocsDescription>
      <div className="flex flex-row flex-wrap items-center gap-2 border-b border-border pb-6">
        <MarkdownCopyButton markdownUrl={markdownUrl} />
        <ViewOptionsPopover markdownUrl={markdownUrl} />
      </div>
    </>
  );
}

function GuideArticle({ page }: { page: Extract<DocsSourcePage, { type: "docs" }> }) {
  const MDX = page.data.body;
  return (
    <DocsPage toc={page.data.toc} full={page.data.full}>
      <PageHeading page={page} description={page.data.description} />
      <DocsBody>
        <MDX components={getMDXComponents()} />
      </DocsBody>
    </DocsPage>
  );
}

function ApiReferenceArticle({ page }: { page: Extract<DocsSourcePage, { type: "openapi" }> }) {
  return (
    <DocsPage full>
      <PageHeading page={page} />
      <DocsBody>
        <OpenAPIPage {...page.data.getOpenAPIPageProps()} />
      </DocsBody>
    </DocsPage>
  );
}
