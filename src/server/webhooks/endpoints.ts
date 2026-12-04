import "server-only";
import { randomUUID } from "node:crypto";
import { and, count, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { WebhookDeliveryStatus } from "@/db/schema";
import type { WebhookEventType } from "@/lib/events";
import { cancelJobs, kickWorker } from "../jobs/queue";
import { deliveryGroup, scheduleDelivery } from "./deliver";
import { eventEnvelope, insertDelivery } from "./dispatch";
import { decryptSecret, encryptSecret, generateSigningSecret } from "./secrets";
import { checkEndpointUrl } from "./urls";

export const MAX_ENDPOINTS_PER_USER = 10;
export const ROTATION_OVERLAP_MS = 24 * 60 * 60 * 1000;
export const TEST_EVENT_TYPE = "webhook.test";
const DELIVERY_LOG_LIMIT = 50;

export type EndpointView = {
  id: string;
  url: string;
  description: string | null;
  events: string[];
  enabled: boolean;
  failureCount: number;
  disabledReason: string | null;
  rotatingUntil: Date | null;
  createdAt: Date;
};

export type DeliveryView = {
  id: string;
  endpointId: string;
  endpointUrl: string;
  eventId: string;
  eventType: string;
  payload: Record<string, unknown>;
  status: WebhookDeliveryStatus;
  attempts: number;
  responseStatus: number | null;
  responseBody: string | null;
  lastError: string | null;
  durationMs: number | null;
  nextAttemptAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type EndpointInput = { url: string; description: string | null; events: WebhookEventType[] };

export type ServiceResult<T> = { ok: true; value: T } | { ok: false; error: string };

const endpointColumns = {
  id: schema.webhookEndpoint.id,
  url: schema.webhookEndpoint.url,
  description: schema.webhookEndpoint.description,
  events: schema.webhookEndpoint.events,
  enabled: schema.webhookEndpoint.enabled,
  failureCount: schema.webhookEndpoint.failureCount,
  disabledReason: schema.webhookEndpoint.disabledReason,
  previousExpiresAt: schema.webhookEndpoint.previousExpiresAt,
  createdAt: schema.webhookEndpoint.createdAt,
};

function ownedEndpoint(userId: string, id: string) {
  return and(eq(schema.webhookEndpoint.id, id), eq(schema.webhookEndpoint.userId, userId));
}

function toView({ previousExpiresAt, ...row }: { previousExpiresAt: Date | null } & Omit<EndpointView, "rotatingUntil">): EndpointView {
  return { ...row, rotatingUntil: previousExpiresAt && previousExpiresAt > new Date() ? previousExpiresAt : null };
}

/**
 * SOURCE OF TRUTH KEYWORDS: webhook endpoints service, listEndpoints, createEndpoint, updateEndpoint, deleteEndpoint, rotateSecret, revealSecret, sendTestEvent, resendDelivery, listDeliveries
 * WHAT:  Everything the developer settings page does with webhook endpoints and deliveries, always scoped to
 *        the owner's userId.
 * WHY:   Server actions stay thin (auth + Zod); ownership checks and URL/secret rules live here once.
 * WHERE: src/app/app/developers/actions.ts and page.tsx.
 */
export async function listEndpoints(userId: string): Promise<EndpointView[]> {
  const rows = await db.select(endpointColumns).from(schema.webhookEndpoint).where(eq(schema.webhookEndpoint.userId, userId)).orderBy(desc(schema.webhookEndpoint.createdAt));
  return rows.map(toView);
}

export async function createEndpoint(userId: string, input: EndpointInput): Promise<ServiceResult<{ id: string; secret: string }>> {
  const [existing] = await db.select({ value: count() }).from(schema.webhookEndpoint).where(eq(schema.webhookEndpoint.userId, userId));
  if ((existing?.value ?? 0) >= MAX_ENDPOINTS_PER_USER) return { ok: false, error: `You can have up to ${MAX_ENDPOINTS_PER_USER} endpoints.` };
  const checked = await checkEndpointUrl(input.url);
  if (!checked.ok) return checked;
  const secret = generateSigningSecret();
  const [row] = await db
    .insert(schema.webhookEndpoint)
    .values({ userId, url: checked.url, description: input.description, events: input.events, secret: encryptSecret(secret) })
    .returning({ id: schema.webhookEndpoint.id });
  if (!row) return { ok: false, error: "Couldn't save the endpoint." };
  return { ok: true, value: { id: row.id, secret } };
}

export async function updateEndpoint(userId: string, id: string, input: EndpointInput): Promise<ServiceResult<null>> {
  const checked = await checkEndpointUrl(input.url);
  if (!checked.ok) return checked;
  return updateOwned(userId, id, { url: checked.url, description: input.description, events: input.events });
}

export async function enableEndpoint(userId: string, id: string): Promise<ServiceResult<null>> {
  return updateOwned(userId, id, { enabled: true, failureCount: 0, disabledReason: null });
}

export async function disableEndpoint(userId: string, id: string): Promise<ServiceResult<null>> {
  return updateOwned(userId, id, { enabled: false, disabledReason: "Disabled by you." });
}

async function updateOwned(userId: string, id: string, values: Partial<typeof schema.webhookEndpoint.$inferInsert>): Promise<ServiceResult<null>> {
  const rows = await db.update(schema.webhookEndpoint).set(values).where(ownedEndpoint(userId, id)).returning({ id: schema.webhookEndpoint.id });
  return rows.length > 0 ? { ok: true, value: null } : notFound();
}

export async function deleteEndpoint(userId: string, id: string): Promise<ServiceResult<null>> {
  const rows = await db.delete(schema.webhookEndpoint).where(ownedEndpoint(userId, id)).returning({ id: schema.webhookEndpoint.id });
  return rows.length > 0 ? { ok: true, value: null } : notFound();
}

export async function rotateSecret(userId: string, id: string): Promise<ServiceResult<{ secret: string; previousExpiresAt: Date }>> {
  const [row] = await db.select({ secret: schema.webhookEndpoint.secret }).from(schema.webhookEndpoint).where(ownedEndpoint(userId, id));
  if (!row) return notFound();
  const secret = generateSigningSecret();
  const previousExpiresAt = new Date(Date.now() + ROTATION_OVERLAP_MS);
  await db
    .update(schema.webhookEndpoint)
    .set({ secret: encryptSecret(secret), previousSecret: row.secret, previousExpiresAt })
    .where(ownedEndpoint(userId, id));
  return { ok: true, value: { secret, previousExpiresAt } };
}

export async function revealSecret(userId: string, id: string): Promise<ServiceResult<string>> {
  const [row] = await db.select({ secret: schema.webhookEndpoint.secret }).from(schema.webhookEndpoint).where(ownedEndpoint(userId, id));
  return row ? { ok: true, value: decryptSecret(row.secret) } : notFound();
}

export async function sendTestEvent(userId: string, id: string): Promise<ServiceResult<null>> {
  const [endpoint] = await db.select({ id: schema.webhookEndpoint.id, enabled: schema.webhookEndpoint.enabled }).from(schema.webhookEndpoint).where(ownedEndpoint(userId, id));
  if (!endpoint) return notFound();
  if (!endpoint.enabled) return { ok: false, error: "Enable the endpoint before sending a test event." };
  const eventId = `evt_${randomUUID().replaceAll("-", "")}`;
  const payload = eventEnvelope({
    id: eventId,
    type: TEST_EVENT_TYPE,
    createdAt: new Date().toISOString(),
    data: { message: "This is a test event from Sumz AI. Respond with any 2xx status to acknowledge it." },
  });
  await insertDelivery(db, { endpointId: id, userId, eventId, eventType: TEST_EVENT_TYPE, payload });
  kickWorker();
  return { ok: true, value: null };
}

export async function resendDelivery(userId: string, deliveryId: string): Promise<ServiceResult<null>> {
  const [row] = await db
    .select({ id: schema.webhookDelivery.id, enabled: schema.webhookEndpoint.enabled })
    .from(schema.webhookDelivery)
    .innerJoin(schema.webhookEndpoint, eq(schema.webhookEndpoint.id, schema.webhookDelivery.endpointId))
    .where(and(eq(schema.webhookDelivery.id, deliveryId), eq(schema.webhookDelivery.userId, userId)));
  if (!row) return notFound();
  if (!row.enabled) return { ok: false, error: "Enable the endpoint before resending." };
  await cancelJobs(deliveryGroup(deliveryId));
  await db.transaction(async (tx) => {
    await tx.update(schema.webhookDelivery).set({ status: "pending", nextAttemptAt: new Date(), lastError: null }).where(eq(schema.webhookDelivery.id, deliveryId));
    await scheduleDelivery(deliveryId, { executor: tx });
  });
  kickWorker();
  return { ok: true, value: null };
}

export async function listDeliveries(userId: string): Promise<DeliveryView[]> {
  return db
    .select({
      id: schema.webhookDelivery.id,
      endpointId: schema.webhookDelivery.endpointId,
      endpointUrl: schema.webhookEndpoint.url,
      eventId: schema.webhookDelivery.eventId,
      eventType: schema.webhookDelivery.eventType,
      payload: schema.webhookDelivery.payload,
      status: schema.webhookDelivery.status,
      attempts: schema.webhookDelivery.attempts,
      responseStatus: schema.webhookDelivery.responseStatus,
      responseBody: schema.webhookDelivery.responseBody,
      lastError: schema.webhookDelivery.lastError,
      durationMs: schema.webhookDelivery.durationMs,
      nextAttemptAt: schema.webhookDelivery.nextAttemptAt,
      createdAt: schema.webhookDelivery.createdAt,
      updatedAt: schema.webhookDelivery.updatedAt,
    })
    .from(schema.webhookDelivery)
    .innerJoin(schema.webhookEndpoint, eq(schema.webhookEndpoint.id, schema.webhookDelivery.endpointId))
    .where(eq(schema.webhookDelivery.userId, userId))
    .orderBy(desc(schema.webhookDelivery.createdAt))
    .limit(DELIVERY_LOG_LIMIT);
}

function notFound(): { ok: false; error: string } {
  return { ok: false, error: "That endpoint or delivery no longer exists." };
}
