import { Step, Steps } from "fumadocs-ui/components/steps";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";
import { AgentPrompt } from "./mdx/agent-prompt";
import { EventTypes } from "./mdx/event-types";
import { Fact } from "./mdx/fact";
import { Sample } from "./mdx/sample";

/**
 * SOURCE OF TRUTH KEYWORDS: getMDXComponents, MDX components, docs components, Fact, Sample, AgentPrompt, EventTypes
 * WHAT:  The components every docs MDX page can use: Fumadocs defaults (callouts, cards, code blocks), tabs and
 *        steps, plus the Sumz ones that read live config (Fact, Sample, EventTypes, AgentPrompt).
 * WHERE: src/app/docs/[[...slug]]/page.tsx, src/server/docs/llms.ts (Markdown rendering).
 */
export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return { ...defaultMdxComponents, Tab, Tabs, Step, Steps, AgentPrompt, EventTypes, Fact, Sample, ...components };
}
