import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { WebhookDeliveryRow, WebhookEndpointRow } from "@/db/schema";
import { readCapped, safeFetch } from "../article";
import { sendActionEmail } from "../email";
import { integrations, serverEnv } from "../env";
import { JOB_KINDS } from "../jobs/kinds";
import { enqueue, type DbExecutor } from "../jobs/queue";
import { recordUsageNow } from "../telemetry";
import { decryptSecret, signatureHeader } from "./secrets";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** Wait before retry n (after attempt n failed). Ten attempts over about three days. */
export const RETRY_SCHEDULE_MS = [MINUTE, 5 * MINUTE, 30 * MINUTE, 2 * HOUR, 5 * HOUR, 10 * HOUR, 12 * HOUR, 24 * HOUR, 24 * HOUR];
export const MAX_DELIVERY_ATTEMPTS = RETRY_SCHEDULE_MS.length + 1;
export const AUTO_DISABLE_AFTER_FAILURES = 20;
const TIMEOUT_MS = 10_000;
const MAX_RESPONSE_BYTES = 4096;
const JOB_MAX_ATTEMPTS = 3;
const USER_AGENT = "Sumz-Webhooks/1.0 (+https://sumz.roobi.dev/docs/api#webhooks)";

type Outcome = "succeeded" | "retry" | "failed";
type Attempt = { outcome: Outcome; responseStatus: number | null; responseBody: string | null; error: string | null; durationMs: number };
type Target = { delivery: WebhookDeliveryRow; endpoint: WebhookEndpointRow };

/**
 * SOURCE OF TRUTH KEYWORDS: scheduleDelivery, webhook.deliver job, delivery job, groupKey webhook
 * WHAT:  Enqueues one `webhook.deliver` job for a delivery row, optionally at a later time.
 * WHY:   Every path that sends a delivery (fan-out, retries, resend, test events) schedules it the same way,
 *        under one group key so a resend can cancel a queued retry.
 * WHERE: dispatch.ts, endpoints.ts, deliverWebhook() below.
 */
export async function scheduleDelivery(deliveryId: string, options: { executor?: DbExecutor; runAt?: Date } = {}): Promise<void> {
  await enqueue(JOB_KINDS.webhookDeliver, { deliveryId }, { ...options, groupKey: deliveryGroup(deliveryId), maxAttempts: JOB_MAX_ATTEMPTS });
}

export function deliveryGroup(deliveryId: string): string {
  return `webhook:${deliveryId}`;
}

/**
 * SOURCE OF TRUTH KEYWORDS: deliverWebhook, webhook delivery, retry schedule, permanent failure, auto-disable, Sumz-Signature
 * WHAT:  Sends one attempt of a delivery: signed POST via safeFetch (no redirects, 10s, 4KB read), records the
 *        response, schedules the next retry (1m → 24h, 10 attempts) and auto-disables an endpoint after 20
 *        consecutive failed attempts, emailing its owner.
 * WHY:   2xx is success; 4xx other than 408/429 means the receiver rejected the event, so retrying can't help;
 *        everything else (timeouts, 5xx, 408, 429, 3xx) is retried. Retries are scheduled here rather than
 *        by the job runner's generic backoff so `next_attempt_at` in the log is exact.
 * WHERE: The `webhook.deliver` job handler in dispatch.ts.
 */
export async function deliverWebhook(deliveryId: string): Promise<void> {
  const target = await loadTarget(deliveryId);
  if (!target || target.delivery.status === "succeeded") return;
  if (!target.endpoint.enabled) {
    await db.update(schema.webhookDelivery).set({ status: "failed", nextAttemptAt: null, lastError: "Endpoint is disabled." }).where(eq(schema.webhookDelivery.id, deliveryId));
    return;
  }
  const attempt = await sendAttempt(target);
  const disabled = await recordAttempt(target, attempt);
  await recordUsageNow({
    op: "webhook_delivery",
    channel: "system",
    status: attempt.outcome === "succeeded" ? "ok" : "error",
    errorCode: attempt.outcome === "succeeded" ? null : attempt.responseStatus ? `http_${attempt.responseStatus}` : "network_error",
    userId: target.endpoint.userId,
    totalMs: attempt.durationMs,
    meta: { endpointId: target.endpoint.id, status: attempt.responseStatus ?? 0, eventType: target.delivery.eventType },
  });
  if (disabled) await notifyDisabled(target.endpoint);
}

async function loadTarget(deliveryId: string): Promise<Target | null> {
  const [row] = await db
    .select({ delivery: schema.webhookDelivery, endpoint: schema.webhookEndpoint })
    .from(schema.webhookDelivery)
    .innerJoin(schema.webhookEndpoint, eq(schema.webhookEndpoint.id, schema.webhookDelivery.endpointId))
    .where(eq(schema.webhookDelivery.id, deliveryId));
  return row ?? null;
}

async function sendAttempt({ delivery, endpoint }: Target): Promise<Attempt> {
  const body = JSON.stringify(delivery.payload);
  const started = performance.now();
  const elapsed = () => Math.round(performance.now() - started);
  const fetched = await safeFetch(endpoint.url, {
    method: "POST",
    accept: "*/*",
    followRedirects: false,
    timeoutMs: TIMEOUT_MS,
    allowPrivateNetwork: integrations.privateWebhookUrls,
    body,
    headers: {
      "content-type": "application/json",
      "user-agent": USER_AGENT,
      "Sumz-Signature": signatureHeader(body, activeSecrets(endpoint), Math.floor(Date.now() / 1000)),
      "Sumz-Event-Id": delivery.eventId,
      "Sumz-Event-Type": delivery.eventType,
    },
  });
  if (!fetched.ok) {
    const outcome = fetched.code === "unsafe_url" ? "failed" : "retry";
    return { outcome, responseStatus: null, responseBody: null, error: fetched.error, durationMs: elapsed() };
  }
  const status = fetched.response.status;
  const responseBody = await readResponse(fetched.response);
  return { outcome: classify(status), responseStatus: status, responseBody, error: null, durationMs: elapsed() };
}

function activeSecrets(endpoint: WebhookEndpointRow): string[] {
  const current = decryptSecret(endpoint.secret);
  const previousActive = endpoint.previousSecret && endpoint.previousExpiresAt && endpoint.previousExpiresAt > new Date();
  return previousActive && endpoint.previousSecret ? [current, decryptSecret(endpoint.previousSecret)] : [current];
}

async function readResponse(response: Response): Promise<string | null> {
  try {
    const text = await readCapped(response, MAX_RESPONSE_BYTES);
    return text === null ? null : text.slice(0, MAX_RESPONSE_BYTES);
  } catch {
    return null;
  }
}

function classify(status: number): Outcome {
  if (status >= 200 && status < 300) return "succeeded";
  if (status >= 400 && status < 500 && status !== 408 && status !== 429) return "failed";
  return "retry";
}

async function recordAttempt(target: Target, attempt: Attempt): Promise<boolean> {
  const attempts = target.delivery.attempts + 1;
  const willRetry = attempt.outcome === "retry" && attempts < MAX_DELIVERY_ATTEMPTS;
  const nextAttemptAt = willRetry ? new Date(Date.now() + (RETRY_SCHEDULE_MS[attempts - 1] ?? HOUR * 24)) : null;
  return db.transaction(async (tx) => {
    await tx
      .update(schema.webhookDelivery)
      .set({
        status: willRetry ? "retrying" : attempt.outcome === "succeeded" ? "succeeded" : "failed",
        attempts,
        responseStatus: attempt.responseStatus,
        responseBody: attempt.responseBody,
        lastError: attempt.error,
        durationMs: attempt.durationMs,
        nextAttemptAt,
      })
      .where(eq(schema.webhookDelivery.id, target.delivery.id));
    if (nextAttemptAt) await scheduleDelivery(target.delivery.id, { executor: tx, runAt: nextAttemptAt });
    return updateEndpointHealth(tx, target.endpoint.id, attempt.outcome === "succeeded");
  });
}

async function updateEndpointHealth(tx: DbExecutor, endpointId: string, succeeded: boolean): Promise<boolean> {
  if (succeeded) {
    await tx.update(schema.webhookEndpoint).set({ failureCount: 0 }).where(eq(schema.webhookEndpoint.id, endpointId));
    return false;
  }
  const [row] = await tx
    .update(schema.webhookEndpoint)
    .set({ failureCount: sql`${schema.webhookEndpoint.failureCount} + 1` })
    .where(eq(schema.webhookEndpoint.id, endpointId))
    .returning({ failureCount: schema.webhookEndpoint.failureCount });
  if (!row || row.failureCount < AUTO_DISABLE_AFTER_FAILURES) return false;
  const disabled = await tx
    .update(schema.webhookEndpoint)
    .set({ enabled: false, disabledReason: `Disabled automatically after ${AUTO_DISABLE_AFTER_FAILURES} consecutive failed deliveries.` })
    .where(and(eq(schema.webhookEndpoint.id, endpointId), eq(schema.webhookEndpoint.enabled, true)))
    .returning({ id: schema.webhookEndpoint.id });
  return disabled.length > 0;
}

async function notifyDisabled(endpoint: WebhookEndpointRow): Promise<void> {
  const [owner] = await db.select({ email: schema.user.email }).from(schema.user).where(eq(schema.user.id, endpoint.userId));
  if (!owner) return;
  try {
    await sendActionEmail({
      to: owner.email,
      subject: "A Sumz AI webhook endpoint was disabled",
      heading: "We paused a webhook endpoint",
      body: `Deliveries to ${endpoint.url} failed ${AUTO_DISABLE_AFTER_FAILURES} times in a row, so we disabled the endpoint. Fix the receiver, then re-enable it and resend any failed events from the delivery log.`,
      actionLabel: "Review webhooks",
      actionUrl: `${serverEnv.BETTER_AUTH_URL}/app/developers#webhooks`,
    });
  } catch (error) {
    console.error("[webhooks] disable notice failed", error);
  }
}
