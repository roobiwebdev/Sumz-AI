/**
 * SOURCE OF TRUTH KEYWORDS: CODE_THEMES, shiki themes, vesper, github-light, docs code colors
 * WHAT:  The Shiki light/dark theme pair for every code block in /docs (MDX, samples and the API reference).
 * WHY:   Vesper's warm orange suits Ember dark; github-light stays readable on the warm light surface.
 *        source.config.ts repeats the pair because it is compiled outside the app's module graph.
 * WHERE: src/components/docs/mdx/sample.tsx, src/components/docs/openapi-page.tsx.
 */
export const CODE_THEMES = { light: "github-light", dark: "vesper" } as const;
