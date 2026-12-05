import { asMarkdown } from "fumadocs-core/server";
import { CopyPromptButton } from "@/components/ui/copy-prompt-button";
import { docsFacts } from "./facts";

/**
 * SOURCE OF TRUTH KEYWORDS: AgentPrompt, CopyPromptButton in MDX, copy prompt docs, AI agent integration prompt
 * WHAT:  The Copy prompt split button with this deployment's base URL, for use inside MDX pages.
 * WHY:   MDX can't read server env, and the button needs the base URL its prompts point at.
 * WHERE: content/docs/ai-agents.mdx, content/docs/index.mdx.
 */
export function AgentPrompt() {
  if (asMarkdown()) return `[Copy prompt button: copies an integration prompt for AI coding agents, see ${docsFacts().baseUrl}/docs/ai-agents]\n\n`;
  return (
    <div className="not-prose my-6">
      <CopyPromptButton baseUrl={docsFacts().baseUrl} />
    </div>
  );
}
