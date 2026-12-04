import { WEBHOOK_EVENTS, WEBHOOK_EVENT_TYPES } from "@/lib/events";
import { CodeTabs } from "./code";
import { SAMPLE_EVENT, VERIFY_SNIPPET } from "./examples";
import { C, Callout, DocSection, SubHeading } from "./prose";

/**
 * SOURCE OF TRUTH KEYWORDS: ApiWebhooksDocs, webhook docs, event types list, signature verification guide, retries docs
 * WHAT:  The webhooks guide: setup, the event list (from WEBHOOK_EVENTS), payload shape, Sumz-Signature
 *        verification with a Node snippet, retries, auto-disable and secret rotation.
 * WHERE: src/app/docs/api/page.tsx.
 */
export function ApiWebhooksDocs({ testEventType, maxAttempts, disableAfter }: { testEventType: string; maxAttempts: number; disableAfter: number }) {
  return (
    <DocSection id="webhooks" eyebrow="Webhooks" title="Webhooks">
      <p>
        Webhooks push events to your server as they happen, so you don&apos;t have to poll. Add an endpoint on the Developers page, pick the
        events it should receive and copy its signing secret. Sumz sends a <C>POST</C> with a JSON body; reply with any <C>2xx</C> within
        10 seconds to acknowledge it.
      </p>

      <SubHeading id="webhook-events">Event types</SubHeading>
      <ul className="divide-y divide-border rounded-2xl border border-border">
        {WEBHOOK_EVENT_TYPES.map((type) => (
          <li key={type} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-baseline sm:gap-4">
            <code className="shrink-0 font-mono text-sm text-foreground sm:w-44">{type}</code>
            <span className="text-sm">{WEBHOOK_EVENTS[type]}</span>
          </li>
        ))}
        <li className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-baseline sm:gap-4">
          <code className="shrink-0 font-mono text-sm text-foreground sm:w-44">{testEventType}</code>
          <span className="text-sm">Sent only when you press “Send test” on an endpoint. Always delivered, whatever the endpoint subscribes to.</span>
        </li>
      </ul>

      <SubHeading id="webhook-payload">Payload and headers</SubHeading>
      <CodeTabs samples={[{ label: "Event", language: "json", code: JSON.stringify(SAMPLE_EVENT, null, 2) }]} title="POST body" />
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

      <SubHeading id="webhook-signatures">Verify signatures</SubHeading>
      <p>
        Anyone can POST to a public URL, so check every request. The signature is an HMAC-SHA256, keyed with your endpoint&apos;s{" "}
        <C>whsec_…</C> secret, of the string <C>{"<t>.<raw body>"}</C>. Compute it over the raw bytes you received, compare in constant
        time, and reject timestamps older than five minutes to stop replays. During a secret rotation the header carries two <C>v1</C>{" "}
        values, one per secret; accept the request if either matches.
      </p>
      <CodeTabs samples={[{ label: "Node.js (Express)", language: "js", code: VERIFY_SNIPPET }]} title="Node.js" />

      <SubHeading id="webhook-retries">Retries and failures</SubHeading>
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

      <SubHeading id="webhook-rotation">Rotating secrets</SubHeading>
      <p>
        <strong>Rotate secret</strong> issues a new secret immediately. For 24 hours, deliveries are signed with both the new and the previous
        secret, so you can deploy the new one without dropping events.
      </p>
    </DocSection>
  );
}
