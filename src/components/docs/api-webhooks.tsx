import { WEBHOOK_EVENTS, WEBHOOK_EVENT_TYPES } from "@/lib/events";
import { CodeTabs } from "./code";
import { SAMPLE_EVENT, SAMPLE_SIGNATURE_HEADERS, VERIFY_SNIPPET } from "./examples";
import { C, Callout, DocBlock, DocSection, Steps } from "./prose";

/**
 * SOURCE OF TRUTH KEYWORDS: ApiWebhooksDocs, webhook docs, event types list, signature verification guide, retries docs, secret rotation
 * WHAT:  The webhooks guide: setup, the event list (from WEBHOOK_EVENTS), payload and headers, a step-by-step
 *        Sumz-Signature verification guide with a Node snippet, retries, auto-disable and secret rotation.
 * WHERE: src/app/docs/api/page.tsx.
 */
export function ApiWebhooksDocs({ testEventType, maxAttempts, disableAfter }: { testEventType: string; maxAttempts: number; disableAfter: number }) {
  return (
    <DocSection
      id="webhooks"
      eyebrow="Webhooks"
      title="Webhooks"
      aside={
        <>
          <CodeTabs samples={[{ label: "Event", language: "json", code: JSON.stringify(SAMPLE_EVENT, null, 2) }]} title="POST body" bodyClassName="max-h-80" />
          <CodeTabs samples={[{ label: "Headers", language: "http", code: SAMPLE_SIGNATURE_HEADERS }]} title="Request headers" />
        </>
      }
      footer={
        <>
          <EventTypes testEventType={testEventType} />
          <SignatureGuide />
          <Retries maxAttempts={maxAttempts} disableAfter={disableAfter} />
        </>
      }
    >
      <p>
        Webhooks push events to your server as they happen, so you don&apos;t have to poll. Add an endpoint on the Developers page, pick the
        events it should receive and copy its signing secret. Sumz sends a <C>POST</C> with a JSON body; reply with any <C>2xx</C> within
        10 seconds to acknowledge it.
      </p>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          <C>Sumz-Signature</C>: <C>t=&lt;unix seconds&gt;,v1=&lt;hex HMAC-SHA256&gt;</C>
        </li>
        <li>
          <C>Sumz-Event-Id</C> and <C>Sumz-Event-Type</C>: the same as <C>id</C> and <C>type</C> in the body
        </li>
        <li>
          <C>User-Agent</C>: <C>Sumz-Webhooks/1.0</C>
        </li>
      </ul>
    </DocSection>
  );
}

function EventTypes({ testEventType }: { testEventType: string }) {
  const rows = [
    ...WEBHOOK_EVENT_TYPES.map((type) => ({ type, description: WEBHOOK_EVENTS[type] })),
    { type: testEventType, description: "Sent only when you press “Send test” on an endpoint. Always delivered, whatever the endpoint subscribes to." },
  ];
  return (
    <DocBlock id="webhook-events" title="Event types">
      <ul className="divide-y divide-border overflow-hidden rounded-2xl card-surface">
        {rows.map((row) => (
          <li key={row.type} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-baseline sm:gap-4">
            <code className="shrink-0 font-mono text-[13px] text-brand sm:w-44">{row.type}</code>
            <span className="text-sm text-muted">{row.description}</span>
          </li>
        ))}
      </ul>
    </DocBlock>
  );
}

function SignatureGuide() {
  return (
    <DocBlock id="webhook-signatures" title="Verify signatures" aside={<CodeTabs samples={[{ label: "Node.js (Express)", language: "js", code: VERIFY_SNIPPET }]} title="Node.js · Express" bodyClassName="max-h-[32rem]" />}>
      <p>
        Anyone can POST to a public URL, so check every request before you trust it. The signature is an HMAC-SHA256 keyed with your
        endpoint&apos;s <C>whsec_…</C> secret.
      </p>
      <Steps
        steps={[
          {
            title: "Read the raw body",
            body: <>Use the exact bytes you received. Parsing and re-serialising the JSON changes them and breaks the signature.</>,
          },
          {
            title: "Split the header",
            body: (
              <>
                Take <C>t</C> and every <C>v1</C> from <C>Sumz-Signature</C>. During a secret rotation there are two <C>v1</C> values, one per
                secret.
              </>
            ),
          },
          {
            title: "Compute the expected signature",
            body: (
              <>
                HMAC-SHA256 of <C>{"<t>.<raw body>"}</C> with your secret, hex encoded.
              </>
            ),
          },
          {
            title: "Compare and check the time",
            body: <>Compare in constant time, accept if any v1 matches, and reject timestamps older than five minutes to stop replays.</>,
          },
        ]}
      />
    </DocBlock>
  );
}

function Retries({ maxAttempts, disableAfter }: { maxAttempts: number; disableAfter: number }) {
  return (
    <>
      <DocBlock id="webhook-retries" title="Retries and failures">
        <p>
          A delivery succeeds on any <C>2xx</C>. A <C>4xx</C> other than <C>408</C> or <C>429</C> means you rejected the event, so we
          don&apos;t retry it. Timeouts, connection errors, redirects (we never follow them), <C>408</C>, <C>429</C> and <C>5xx</C> are retried
          up to {maxAttempts} attempts in total, after 1 minute, 5 minutes, 30 minutes, 2, 5, 10 and 12 hours, then daily: about three days
          in all. Retries reuse the same event id, so deduplicate on <C>id</C>.
        </p>
        <Callout>
          After {disableAfter} failed attempts in a row we disable the endpoint and email you. Fix your receiver, enable the endpoint again and
          use <strong>Resend</strong> in the delivery log for anything you missed.
        </Callout>
      </DocBlock>
      <DocBlock id="webhook-rotation" title="Rotating secrets">
        <p>
          <strong>Rotate secret</strong> issues a new secret immediately. For 24 hours, deliveries are signed with both the new and the previous
          secret, so you can deploy the new one without dropping events.
        </p>
      </DocBlock>
    </>
  );
}
