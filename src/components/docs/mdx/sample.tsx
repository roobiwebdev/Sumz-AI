import { asMarkdown } from "fumadocs-core/server";
import { ServerCodeBlock } from "fumadocs-ui/components/codeblock.rsc";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import type { CodeSample } from "../code";
import { CODE_THEMES } from "./code-themes";
import { docsSamples, isDocsSampleName } from "./samples";

function fence(sample: CodeSample): string {
  return `\`\`\`${sample.language} title="${sample.label}"\n${sample.code}\n\`\`\``;
}

function SampleCode({ sample, title }: { sample: CodeSample; title?: string }) {
  return <ServerCodeBlock code={sample.code} lang={sample.language} themes={CODE_THEMES} defaultColor={false} codeblock={{ title }} />;
}

/**
 * SOURCE OF TRUTH KEYWORDS: Sample, MDX code sample, docs code tabs, cURL JavaScript tabs, Shiki code block
 * WHAT:  Renders a named sample group from docsSamples(): one Shiki code block, or tabs when there are several
 *        (cURL / JavaScript, Node / Python). In Markdown (llms, search) it becomes fenced code blocks.
 * WHERE: content/docs/**.mdx via src/components/docs/mdx-components.tsx.
 */
export function Sample({ name }: { name: string }) {
  if (!isDocsSampleName(name)) throw new Error(`Unknown docs sample "${name}"`);
  const { title, samples } = docsSamples()[name];
  if (asMarkdown()) return `${samples.map(fence).join("\n\n")}\n\n`;
  const [only] = samples;
  if (only && samples.length === 1) return <SampleCode sample={only} title={title} />;
  return (
    <Tabs items={samples.map((sample) => sample.label)}>
      {samples.map((sample) => (
        <Tab key={sample.label} value={sample.label}>
          <SampleCode sample={sample} />
        </Tab>
      ))}
    </Tabs>
  );
}
