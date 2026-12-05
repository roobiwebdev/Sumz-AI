import type { CodeSample } from "./code";

/**
 * SOURCE OF TRUTH KEYWORDS: apiExamples, curl examples, fetch examples, sample responses, verifySumzSignature snippet
 * WHAT:  Every request sample shown in the docs, built from the deployment's base URL.
 * WHY:   Kept apart from layout so the samples can be checked against the real API in one place. The /docs
 *        API reference (as x-codeSamples), the docs guides and the landing Developers section all read them.
 * WHERE: src/server/docs/api-reference.ts, src/components/docs/mdx/samples.ts, landing/sections/developers.tsx.
 */
export function apiExamples(baseUrl: string) {
  const api = `${baseUrl}/api/v1`;
  const pair = (curl: string, js: string): CodeSample[] => [
    { label: "cURL", language: "bash", code: curl },
    { label: "JavaScript", language: "js", code: js },
  ];
  return {
    quickstart: pair(
      `curl "${api}/summaries" \\
  -H "Authorization: Bearer $SUMZ_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"url": "https://example.com/blog/launch"}'`,
      `const response = await fetch("${api}/summaries", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.SUMZ_API_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ url: "https://example.com/blog/launch" }),
});
const summary = await response.json();
console.log(summary.sections);`,
    ),
    create: pair(
      `curl "${api}/summaries" \\
  -H "Authorization: Bearer $SUMZ_API_KEY" \\
  -H "Content-Type: application/json" \\
  -H "Idempotency-Key: 6f1c2a52-4b8e-4f0e-9d63-0c1f5b2a7e10" \\
  -d '{"url": "https://example.com/blog/launch"}'`,
      `const response = await fetch("${api}/summaries", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.SUMZ_API_KEY}\`,
    "Content-Type": "application/json",
    "Idempotency-Key": crypto.randomUUID(),
  },
  body: JSON.stringify({ url: "https://example.com/blog/launch" }),
});
if (!response.ok) {
  const { error } = await response.json();
  throw new Error(\`\${error.code}: \${error.message} (\${error.request_id})\`);
}
const summary = await response.json();`,
    ),
    list: pair(
      `curl "${api}/summaries?limit=20" \\
  -H "Authorization: Bearer $SUMZ_API_KEY"`,
      `async function* allSummaries() {
  let cursor = null;
  do {
    const query = new URLSearchParams({ limit: "100", ...(cursor ? { cursor } : {}) });
    const response = await fetch(\`${api}/summaries?\${query}\`, {
      headers: { Authorization: \`Bearer \${process.env.SUMZ_API_KEY}\` },
    });
    const page = await response.json();
    yield* page.data;
    cursor = page.next_cursor;
  } while (cursor);
}`,
    ),
    retrieve: pair(
      `curl "${api}/summaries/8c0f4b9e-2d7a-4e51-9a3f-6b2d1c0e7f45" \\
  -H "Authorization: Bearer $SUMZ_API_KEY"`,
      `const response = await fetch(\`${api}/summaries/\${id}\`, {
  headers: { Authorization: \`Bearer \${process.env.SUMZ_API_KEY}\` },
});
const summary = await response.json();`,
    ),
    remove: pair(
      `curl -X DELETE "${api}/summaries/8c0f4b9e-2d7a-4e51-9a3f-6b2d1c0e7f45" \\
  -H "Authorization: Bearer $SUMZ_API_KEY"`,
      `await fetch(\`${api}/summaries/\${id}\`, {
  method: "DELETE",
  headers: { Authorization: \`Bearer \${process.env.SUMZ_API_KEY}\` },
});`,
    ),
    me: pair(
      `curl "${api}/me" \\
  -H "Authorization: Bearer $SUMZ_API_KEY"`,
      `const response = await fetch("${api}/me", {
  headers: { Authorization: \`Bearer \${process.env.SUMZ_API_KEY}\` },
});
const { usage } = await response.json();
console.log(\`\${usage.summaries.limit - usage.summaries.used} summaries left today\`);`,
    ),
  };
}

export const SAMPLE_SUMMARY = {
  object: "summary",
  id: "8c0f4b9e-2d7a-4e51-9a3f-6b2d1c0e7f45",
  url: "https://example.com/blog/launch",
  title: "We rebuilt our search engine",
  content:
    "The team replaced its search backend with a hybrid vector and keyword index.\nQuery latency fell from 900 ms to 120 ms while relevance scores rose 18%.\nFaster, better search lowers support load and makes the product feel instant.",
  sections: [
    { label: "Main point", text: "The team replaced its search backend with a hybrid vector and keyword index." },
    { label: "Key facts", text: "Query latency fell from 900 ms to 120 ms while relevance scores rose 18%." },
    { label: "Why it matters", text: "Faster, better search lowers support load and makes the product feel instant." },
  ],
  source: "api",
  created_at: "2026-12-04T09:30:12.512Z",
};

export const SAMPLE_LIST = { object: "list", data: [SAMPLE_SUMMARY], has_more: true, next_cursor: "WyIyMDI2LTEyLTA0IDA5OjMwOjEyLjUxMjM0KzAwIiwiOGMwZjRiOWUiXQ" };

export const SAMPLE_DELETED = { object: "summary", id: SAMPLE_SUMMARY.id, deleted: true };

export const SAMPLE_ME = {
  object: "user",
  id: "usr_2b7e9c",
  name: "Ada Lovelace",
  email: "ada@example.com",
  plan: "free",
  api_key: { id: "key_9f3a1c", name: "Production server" },
  usage: { summaries: { used: 7, limit: 25, resets_at: "2026-12-05T00:00:00.000Z" } },
  rate_limit: { requests_per_minute: 60 },
};

export const SAMPLE_ERROR = {
  error: {
    type: "invalid_request_error",
    code: "no_text",
    message: "We couldn't find article text on that page. It may need a login or load its text with JavaScript.",
    param: "url",
    request_id: "req_8f14e45fceea167a5a36dedd",
  },
};

export const SAMPLE_EVENT = {
  id: "evt_3b1f0c2a9d8e4f6a8c7b5d4e3f2a1b0c",
  object: "event",
  type: "summary.created",
  created_at: "2026-12-04T09:30:12.640Z",
  data: {
    id: SAMPLE_SUMMARY.id,
    url: SAMPLE_SUMMARY.url,
    title: SAMPLE_SUMMARY.title,
    content: SAMPLE_SUMMARY.content,
    source: "api",
    created_at: SAMPLE_SUMMARY.created_at,
  },
};

export const VERIFY_SNIPPET = `import crypto from "node:crypto";
import express from "express";

const TOLERANCE_SECONDS = 300;

export function verifySumzSignature(rawBody, header, secret) {
  const parts = header.split(",").map((part) => part.split("="));
  const timestamp = Number(parts.find(([key]) => key === "t")?.[1]);
  const signatures = parts.filter(([key]) => key === "v1").map(([, value]) => value);
  if (!timestamp || Math.abs(Date.now() / 1000 - timestamp) > TOLERANCE_SECONDS) return false;
  const expected = crypto.createHmac("sha256", secret).update(\`\${timestamp}.\${rawBody}\`).digest("hex");
  return signatures.some(
    (signature) =>
      signature.length === expected.length &&
      crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected)),
  );
}

const app = express();

// Use the raw body: re-serialising parsed JSON changes the bytes and breaks the signature.
app.post("/webhooks/sumz", express.raw({ type: "application/json" }), (req, res) => {
  const rawBody = req.body.toString("utf8");
  const header = req.get("Sumz-Signature") ?? "";
  if (!verifySumzSignature(rawBody, header, process.env.SUMZ_WEBHOOK_SECRET)) {
    return res.status(400).send("Invalid signature");
  }
  const event = JSON.parse(rawBody);
  // Deduplicate on event.id: retries deliver the same id.
  res.sendStatus(200);
});

app.listen(3000);`;

export const SAMPLE_SIGNATURE_HEADERS = `POST /webhooks/sumz HTTP/1.1
Content-Type: application/json
User-Agent: Sumz-Webhooks/1.0
Sumz-Event-Id: ${SAMPLE_EVENT.id}
Sumz-Event-Type: ${SAMPLE_EVENT.type}
Sumz-Signature: t=1796376612,v1=5257a869e7ecebeda32affa62cdca3fa51cad7e77a0e56ff536d0ce8e108d8bd`;

export const VERIFY_SNIPPET_PYTHON = `import hashlib
import hmac
import os
import time

from flask import Flask, abort, request

TOLERANCE_SECONDS = 300


def verify_sumz_signature(raw_body: bytes, header: str, secret: str) -> bool:
    parts = [part.split("=", 1) for part in header.split(",") if "=" in part]
    timestamps = [value for key, value in parts if key == "t"]
    signatures = [value for key, value in parts if key == "v1"]
    if not timestamps or not timestamps[0].isdigit():
        return False
    timestamp = int(timestamps[0])
    if abs(time.time() - timestamp) > TOLERANCE_SECONDS:
        return False
    signed = f"{timestamp}.".encode() + raw_body
    expected = hmac.new(secret.encode(), signed, hashlib.sha256).hexdigest()
    return any(hmac.compare_digest(signature, expected) for signature in signatures)


app = Flask(__name__)


@app.post("/webhooks/sumz")
def sumz_webhook():
    # Use the raw body: re-serialising parsed JSON changes the bytes and breaks the signature.
    raw_body = request.get_data()
    header = request.headers.get("Sumz-Signature", "")
    if not verify_sumz_signature(raw_body, header, os.environ["SUMZ_WEBHOOK_SECRET"]):
        abort(400)
    event = request.get_json()
    # Deduplicate on event["id"]: retries deliver the same id.
    return "", 200`;

export const AUTH_HEADER = "Authorization: Bearer sumz_live_xxxxxxxxxxxxxxxxxxxxxxxx";

export const IDEMPOTENCY_HEADERS = `# First request
Idempotency-Key: 6f1c2a52-4b8e-4f0e-9d63-0c1f5b2a7e10

# Any retry within 24 hours gets the stored response
Idempotent-Replayed: true`;

export function rateLimitedResponse(ratePerMinute: number): string {
  return `HTTP/1.1 429 Too Many Requests
Retry-After: 12
X-RateLimit-Limit: ${ratePerMinute}
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1796376660`;
}
