import { asMarkdown } from "fumadocs-core/server";
import { docsFacts, isDocsFactName } from "./facts";

/**
 * SOURCE OF TRUTH KEYWORDS: Fact, MDX fact, live limit, docs value, inline config value
 * WHAT:  Prints one value from docsFacts() inline, e.g. `<Fact name="dailyLimit" />`; `code` wraps it in <code>.
 * WHY:   Limits and names in prose come from config, in the page and in its Markdown (llms) form alike.
 * WHERE: content/docs/**.mdx via src/components/docs/mdx-components.tsx.
 */
export function Fact({ name, code = false }: { name: string; code?: boolean }) {
  if (!isDocsFactName(name)) throw new Error(`Unknown docs fact "${name}"`);
  const value = String(docsFacts()[name]);
  if (asMarkdown()) return code ? `\`${value}\`` : value;
  return code ? <code>{value}</code> : <>{value}</>;
}
