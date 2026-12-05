import { WEBHOOK_EVENTS, WEBHOOK_EVENT_TYPES } from "./events";

export const PROMPT_TARGETS = ["generic", "claude-code", "codex", "cursor", "replit", "lovable", "bolt", "v0"] as const;

export type PromptTarget = (typeof PROMPT_TARGETS)[number];

type TargetGuide = { label: string; where: string; steps: string[] };

const TARGET_GUIDES: Record<PromptTarget, TargetGuide> = {
  generic: {
    label: "Any AI agent",
    where: "the app's existing server layer",
    steps: [
      "Detect the framework and language this project uses and follow its existing conventions.",
      "Put the Sumz client in the server layer (API route, server action, edge/serverless function or backend service).",
    ],
  },
  "claude-code": {
    label: "Claude Code",
    where: "the server layer that CLAUDE.md (or the codebase) describes",
    steps: [
      "Read CLAUDE.md and any project rules first, then search the codebase for an existing HTTP client or env module to reuse.",
      "Plan the change briefly, then implement it in small commits on a feature branch.",
      "Add SUMZ_API_KEY to the env schema/example file (never commit the real value).",
      "Run the project's type-check, lint and tests before you finish and report the results.",
    ],
  },
  codex: {
    label: "Codex",
    where: "the server layer described in AGENTS.md (or the codebase)",
    steps: [
      "Read AGENTS.md if present and follow its conventions; inspect package files to detect the stack.",
      "Work in small, verifiable steps and run the test/lint/type-check commands in the sandbox after each step.",
      "Mock the Sumz HTTP calls in tests; never call the real API from the test suite.",
    ],
  },
  cursor: {
    label: "Cursor",
    where: "the project's server code",
    steps: [
      "Create `.cursor/rules/sumz.mdc` containing the API contract below so future edits stay consistent.",
      "Reference the existing API/route files with @ before editing, and keep the Sumz client in one module.",
      "Add SUMZ_API_KEY to `.env.local` / `.env.example` and the env validation the project uses.",
    ],
  },
  replit: {
    label: "Replit",
    where: "the Repl's backend (Express, Flask, FastAPI or Next.js API routes)",
    steps: [
      "Store the key in Replit Secrets as SUMZ_API_KEY and read it from the environment on the server only.",
      "If the Repl is frontend-only, add a minimal backend route that proxies to Sumz; never call Sumz from the browser.",
      "Make sure the deployment (Autoscale/Reserved VM) also has the SUMZ_API_KEY secret set.",
    ],
  },
  lovable: {
    label: "Lovable",
    where: "a Supabase Edge Function",
    steps: [
      "Lovable apps are React frontends: create a Supabase Edge Function `sumz-summarize` that calls Sumz.",
      "Store the key with Supabase secrets as SUMZ_API_KEY; the React code calls the edge function, never Sumz directly.",
      "Require a signed-in Supabase user in the edge function so only your users can spend your quota.",
    ],
  },
  bolt: {
    label: "Bolt.new",
    where: "a server route in the generated full-stack app",
    steps: [
      "Use the app's server side (Next.js route handler, Remix/Astro action or an Express route) for every Sumz call.",
      "Add SUMZ_API_KEY to `.env` (and `.env.example` without the value) and to the hosting provider's env settings on deploy.",
      "Keep the UI calling your own route, not Sumz, so the key never reaches the WebContainer preview's client bundle.",
    ],
  },
  v0: {
    label: "v0 by Vercel",
    where: "Next.js App Router route handlers and server actions",
    steps: [
      "Create `lib/sumz.ts` (server-only client), `app/api/summaries/route.ts` and a server action for the form.",
      "Read SUMZ_API_KEY from process.env and add it in the Vercel project's Environment Variables.",
      "Build the UI with shadcn/ui components: URL input, submit button with pending state, and a result card.",
    ],
  },
};

export function isPromptTarget(value: unknown): value is PromptTarget {
  return typeof value === "string" && PROMPT_TARGETS.some((target) => target === value);
}

export function promptTargetLabel(target: PromptTarget): string {
  return TARGET_GUIDES[target].label;
}

/**
 * SOURCE OF TRUTH KEYWORDS: buildIntegrationPrompt, master prompt, AI agent prompt, copy prompt, integrate Sumz, PromptTarget
 * WHAT:  A complete, copy-ready prompt that tells an AI coding agent how to integrate the Sumz public API
 *        (auth, endpoints, response shapes, errors, limits, webhooks), with steps tuned per tool.
 * WHY:   Developers paste it into Claude Code, Codex, Cursor, Replit, Lovable, Bolt or v0 and get a correct,
 *        secure integration (key server-side, retries, idempotency, signature checks) on the first try.
 * WHERE: src/components/ui/copy-prompt-button.tsx (landing developers section, /docs, /app/developers).
 */
export function buildIntegrationPrompt(target: PromptTarget, baseUrl: string): string {
  const guide = TARGET_GUIDES[target];
  return [
    `# Integrate Sumz AI article summaries into this app`,
    ``,
    `You are adding Sumz AI to this project. Sumz turns any article URL into a three-sentence summary`,
    `(main point, key facts, why it matters) and keeps it in the user's Sumz library.`,
    `Implement it in ${guide.where}.`,
    ``,
    `## Goal`,
    `- A server-side Sumz client module (one place, typed).`,
    `- A UI where a user pastes an article URL and sees the title plus the three labelled sentences.`,
    `- Loading, empty and error states, including "daily limit reached" and "try again later".`,
    `- Optional: a list of recent summaries with "load more" pagination, and a webhook receiver.`,
    ``,
    `## Setup`,
    `- Base URL: ${baseUrl}/api/v1`,
    `- API key: created at ${baseUrl}/app/developers (format \`sumz_live_…\`). Read it from the SUMZ_API_KEY`,
    `  environment variable. **Never expose it to the browser or commit it.** All calls go through the server.`,
    `- Auth header on every request: \`Authorization: Bearer $SUMZ_API_KEY\``,
    `- Full OpenAPI 3.1 spec: ${baseUrl}/api/v1/openapi.json  ·  Docs: ${baseUrl}/docs  ·  LLM-ready docs: ${baseUrl}/llms-full.txt`,
    ``,
    `## Endpoints`,
    `- \`POST /summaries\` body \`{"url": "https://…"}\` → 201 Summary. Send an \`Idempotency-Key\` header`,
    `  (a UUID per user action) so retries never create duplicates. Takes ~5–20 s: set a 60 s timeout.`,
    `- \`GET /summaries?limit=20&cursor=…\` → \`{object:"list", data: Summary[], has_more, next_cursor}\`, newest`,
    `  first, limit 1–100. Pass \`next_cursor\` back as \`cursor\` for the next page.`,
    `- \`GET /summaries/{id}\` → Summary  ·  \`DELETE /summaries/{id}\` → \`{object:"summary", id, deleted:true}\``,
    `- \`GET /me\` → account, plan, today's usage \`{used, limit, resets_at}\` and \`rate_limit.requests_per_minute\`.`,
    ``,
    `Summary object:`,
    "```json",
    `{ "object": "summary", "id": "uuid", "url": "https://…", "title": "string | null",`,
    `  "content": "three sentences, one per line",`,
    `  "sections": [{ "label": "Main point", "text": "…" }, { "label": "Key facts", "text": "…" }, { "label": "Why it matters", "text": "…" }],`,
    `  "source": "api", "created_at": "ISO-8601" }`,
    "```",
    `Render \`sections\` (label + text); treat all text as plain text, never as HTML.`,
    ``,
    `## Errors (every non-2xx response)`,
    `\`{"error": {"type", "code", "message", "param"?, "request_id"}}\` — show \`message\` to users, log \`request_id\`.`,
    `- 400 \`invalid_request_error\`: bad JSON or URL (\`param: "url"\`).`,
    `- 401 \`authentication_error\`: missing/invalid key.`,
    `- 422 \`invalid_request_error\`: the page can't be summarized (\`unsafe_url\`, \`fetch_failed\`, \`not_html\`, \`no_text\`, \`empty_summary\`). Don't retry.`,
    `- 429 \`rate_limit_error\`: \`rate_limited\` (per-key per-minute limit) or \`quota_exceeded\` (daily limit, resets at`,
    `  UTC midnight). Respect the \`Retry-After\` header; never retry \`quota_exceeded\` before it.`,
    `- 503 \`api_error\`: AI temporarily unavailable. Retry with exponential backoff (max 3 tries) honouring \`Retry-After\`.`,
    `Every response carries \`X-Request-Id\` and \`X-RateLimit-Limit/Remaining/Reset\` headers.`,
    ``,
    `## Webhooks (optional)`,
    `Register an HTTPS endpoint at ${baseUrl}/app/developers. Events:`,
    ...WEBHOOK_EVENT_TYPES.map((type) => `- \`${type}\`: ${WEBHOOK_EVENTS[type]}`),
    `Body: \`{id, object:"event", type, created_at, data}\`. Headers: \`Sumz-Event-Id\`, \`Sumz-Event-Type\`,`,
    `\`Sumz-Signature: t=<unix>,v1=<hex>\`. Verify before trusting the body:`,
    `1. Read the **raw** request body (don't re-serialize parsed JSON).`,
    `2. expected = HMAC-SHA256(secret = SUMZ_WEBHOOK_SECRET, message = \`\${t}.\${rawBody}\`) as hex.`,
    `3. Accept if any \`v1\` value matches (constant-time compare; two values appear during secret rotation)`,
    `   and |now − t| ≤ 300 s. Otherwise return 400.`,
    `4. Respond 2xx within 10 s, dedupe on \`id\` (retries resend the same id), do slow work async.`,
    ``,
    `## Steps for this environment (${guide.label})`,
    ...guide.steps.map((step, index) => `${index + 1}. ${step}`),
    ``,
    `## Definition of done`,
    `- The key is only read on the server; the browser bundle contains no Sumz key or direct Sumz calls.`,
    `- Inputs are validated (http/https URL) before calling Sumz; errors map to friendly messages.`,
    `- Retries use backoff + Idempotency-Key; 422 and quota errors are not retried.`,
    `- Types for Summary, list and error responses match the shapes above.`,
    `- Briefly report the files you changed and how to set SUMZ_API_KEY.`,
  ].join("\n");
}

/**
 * SOURCE OF TRUTH KEYWORDS: buildCurlCommand, curl example, quick test command
 * WHAT:  A one-line-per-flag curl that creates a summary, for the "Copy cURL" menu item.
 * WHERE: src/components/ui/copy-prompt-button.tsx.
 */
export function buildCurlCommand(baseUrl: string): string {
  return [
    `curl ${baseUrl}/api/v1/summaries \\`,
    `  -H "Authorization: Bearer $SUMZ_API_KEY" \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -H "Idempotency-Key: $(uuidgen)" \\`,
    `  -d '{"url":"https://paulgraham.com/greatwork.html"}'`,
  ].join("\n");
}
