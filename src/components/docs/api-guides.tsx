import Link from "next/link";
import { CodeTabs } from "./code";
import { apiExamples, SAMPLE_ERROR } from "./examples";
import { C, Callout, DocSection } from "./prose";

const ERROR_ROWS: { status: string; type: string; codes: string; meaning: string }[] = [
  { status: "400", type: "invalid_request_error", codes: "parameter_invalid, invalid_json", meaning: "A parameter is missing or malformed. `param` names it." },
  { status: "401", type: "authentication_error", codes: "missing_api_key, invalid_api_key", meaning: "No key, or the key is wrong, revoked or expired." },
  { status: "404", type: "invalid_request_error", codes: "resource_missing, route_not_found", meaning: "The object doesn't exist or isn't yours." },
  { status: "409", type: "idempotency_error", codes: "idempotency_key_in_use", meaning: "The first request with this key is still running." },
  { status: "422", type: "invalid_request_error", codes: "unsafe_url, fetch_failed, not_html, no_text, empty_summary", meaning: "The link can't be read or summarized. Retrying the same URL won't help." },
  { status: "422", type: "idempotency_error", codes: "idempotency_key_reused", meaning: "The key was already used with a different body." },
  { status: "429", type: "rate_limit_error", codes: "rate_limited", meaning: "Over the per-minute limit. Wait for Retry-After." },
  { status: "429", type: "rate_limit_error", codes: "quota_exceeded", meaning: "Daily summary quota used up. Retry-After points at midnight UTC." },
  { status: "500", type: "api_error", codes: "internal_error", meaning: "Our fault. Retry with backoff and quote the request_id." },
  { status: "503", type: "api_error", codes: "ai_busy, ai_unavailable, not_configured", meaning: "The AI provider is unavailable. Safe to retry after Retry-After." },
];

/**
 * SOURCE OF TRUTH KEYWORDS: ApiGuides, docs introduction, authentication docs, errors table, rate limits docs, idempotency docs, pagination docs
 * WHAT:  The conceptual half of /docs/api: quickstart, auth, errors, rate limits, idempotency and pagination.
 * WHERE: src/app/docs/api/page.tsx.
 */
export function ApiGuides({ baseUrl, ratePerMinute, dailyLimit }: { baseUrl: string; ratePerMinute: number; dailyLimit: number }) {
  const examples = apiExamples(baseUrl);
  return (
    <>
      <DocSection id="introduction" eyebrow="Sumz AI API" title="Introduction">
        <p>
          The Sumz API turns any article link into a three-sentence summary, the same one you get in the app, and lets you read and delete
          your library from your own code. It is a JSON-over-HTTPS REST API with predictable resource URLs, standard status codes and
          Stripe-style errors.
        </p>
        <p>
          Base URL: <C>{`${baseUrl}/api/v1`}</C>. Every summary made through the API also appears in your library and fires your webhooks.
        </p>
        <CodeTabs samples={examples.quickstart} title="Quickstart" />
      </DocSection>

      <DocSection id="authentication" eyebrow="Basics" title="Authentication">
        <p>
          Authenticate with an API key in the <C>Authorization</C> header. Create and revoke keys on the{" "}
          <Link href="/app/developers" className="text-brand underline-offset-4 hover:underline">
            Developers
          </Link>{" "}
          page. Keys start with <C>sumz_live_</C> and are shown once, when you create them.
        </p>
        <CodeTabs samples={[{ label: "Header", language: "http", code: "Authorization: Bearer sumz_live_xxxxxxxxxxxxxxxxxxxxxxxx" }]} title="Header" />
        <Callout>
          Keys act as your account. Keep them on your server, never in browser or mobile code, and revoke any key that leaks.
        </Callout>
      </DocSection>

      <DocSection id="errors" eyebrow="Basics" title="Errors">
        <p>
          Successful calls return <C>2xx</C>. Anything else returns the same JSON shape, so you can branch on <C>type</C> and <C>code</C>{" "}
          rather than parsing messages. Every response, success or failure, carries an <C>X-Request-Id</C> header that matches{" "}
          <C>error.request_id</C>.
        </p>
        <CodeTabs samples={[{ label: "Error", language: "json", code: JSON.stringify(SAMPLE_ERROR, null, 2) }]} title="Error · 422" />
        <div className="scrollbar-brand overflow-x-auto rounded-2xl border border-border">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-surface text-xs text-subtle uppercase">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-semibold">Status</th>
                <th scope="col" className="px-4 py-2.5 font-semibold">Type</th>
                <th scope="col" className="px-4 py-2.5 font-semibold">Codes</th>
                <th scope="col" className="px-4 py-2.5 font-semibold">Meaning</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {ERROR_ROWS.map((row) => (
                <tr key={`${row.status}-${row.codes}`} className="align-top">
                  <td className="px-4 py-2.5 font-mono text-foreground">{row.status}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">{row.type}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-foreground/90">{row.codes}</td>
                  <td className="px-4 py-2.5">{row.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="rate-limits" eyebrow="Basics" title="Rate limits and quota">
        <p>
          Each API key may make <strong>{ratePerMinute} requests per minute</strong>. Every authenticated response tells you where you stand:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <C>X-RateLimit-Limit</C>: requests allowed in the window
          </li>
          <li>
            <C>X-RateLimit-Remaining</C>: requests left in this window
          </li>
          <li>
            <C>X-RateLimit-Reset</C>: Unix time (seconds) when the window resets
          </li>
        </ul>
        <p>
          Over the limit you get <C>429 rate_limited</C> with a <C>Retry-After</C> header in seconds. Separately, creating summaries counts
          against your account&apos;s daily quota ({dailyLimit} per day, shared with the web app and extension). When it runs out,{" "}
          <C>POST /v1/summaries</C> returns <C>429 quota_exceeded</C> with <C>Retry-After</C> set to midnight UTC. We use 429 rather than
          402 because no payment unlocks more today: back off and retry tomorrow. Check what&apos;s left with <C>GET /v1/me</C>.
        </p>
      </DocSection>

      <DocSection id="idempotency" eyebrow="Basics" title="Idempotent requests">
        <p>
          Networks fail. To retry <C>POST /v1/summaries</C> safely, send an <C>Idempotency-Key</C> header with a unique value (a UUID works
          well). For 24 hours, any retry with the same key returns the first response, status and body, with{" "}
          <C>Idempotent-Replayed: true</C>, and doesn&apos;t summarize or count against quota again.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Same key, different body: <C>422 idempotency_key_reused</C>.
          </li>
          <li>
            Same key while the first request is still running: <C>409 idempotency_key_in_use</C>. Retry in a moment.
          </li>
          <li>
            <C>429</C> and <C>5xx</C> responses are not stored, so a retry with the same key can still succeed.
          </li>
        </ul>
      </DocSection>

      <DocSection id="pagination" eyebrow="Basics" title="Pagination">
        <p>
          List endpoints return newest first in pages of <C>limit</C> items (default 20, max 100). When <C>has_more</C> is true, pass{" "}
          <C>next_cursor</C> back as <C>cursor</C> to get the next page. Cursors are stable: summaries created while you page through
          don&apos;t shift or duplicate results.
        </p>
      </DocSection>
    </>
  );
}
