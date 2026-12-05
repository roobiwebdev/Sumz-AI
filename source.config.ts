import { defineConfig, defineDocs } from "fumadocs-mdx/config";

/*
 * SOURCE OF TRUTH KEYWORDS: source.config, fumadocs-mdx collections, docs collection, content/docs, shiki themes
 * WHAT:  The Fumadocs MDX collection for the developer docs (content/docs) and the MDX compile options.
 * WHY:   Processed Markdown is kept so /llms.txt, /llms-full.txt and per-page .md files render the same content;
 *        vesper (warm, orange) and github-light suit the Ember palette in each theme.
 * WHERE: Compiled by createMDX in next.config.ts into .source/; read by src/lib/source.ts.
 */
export const docs = defineDocs({
  dir: "content/docs",
  docs: { postprocess: { includeProcessedMarkdown: { headingIds: false } } },
});

export default defineConfig({
  mdxOptions: {
    rehypeCodeOptions: { themes: { light: "github-light", dark: "vesper" } },
  },
});
