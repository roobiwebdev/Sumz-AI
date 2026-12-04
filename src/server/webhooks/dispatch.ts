import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { WEBHOOK_EVENT_TYPES } from "@/lib/events";
import type { DomainEvent } from "../events";
import { JOB_KINDS } from "../jobs/kinds";
import type { DbExecutor } from "../jobs/queue";
import { registerHandler } from "../jobs/registry";
import { deliverWebhook, scheduleDelivery } from "./deliver";

const domainEventSchema = z.object({
  id: z.string().min(1),
  type: z.enum(WEBHOOK_EVENT_TYPES),
  userId: z.string().min(1),
  createdAt: z.string().min(1),
  data: z.record(z.string(), z.unknown()),
});

const deliverPayloadSchema = z.object({ deliveryId: z.uuid() });

/**
 * SOURCE OF TRUTH KEYWORDS: eventEnvelope, webhook payload, event object, id type created_at data
 * WHAT:  The exact JSON body a receiver gets for an event.
 * WHY:   Stored on the delivery row so retries and resends send byte-identical events.
 * WHERE: fanOutEvent() below, test events in endpoints.ts.
 */
export function eventEnvelope(event: Pick<DomainEvent, "id" | "createdAt" | "data"> & { type: string }): Record<string, unknown> {
  return { id: event.id, object: "event", type: event.type, created_at: event.createdAt, data: event.data };
}

/**
 * SOURCE OF TRUTH KEYWORDS: insertDelivery, webhook_delivery insert, queue delivery
 * WHAT:  Inserts one delivery row (skipped if this endpoint already has the event) and schedules its job.
 * WHERE: fanOutEvent() below, sendTestEvent() in endpoints.ts.
 */
export async function insertDelivery(
  executor: DbExecutor,
  input: { endpointId: string; userId: string; eventId: string; eventType: string; payload: Record<string, unknown> },
): Promise<string | null> {
  const [row] = await executor.insert(schema.webhookDelivery).values(input).onConflictDoNothing().returning({ id: schema.webhookDelivery.id });
  if (!row) return null;
  await scheduleDelivery(row.id, { executor });
  return row.id;
}

/**
 * SOURCE OF TRUTH KEYWORDS: fanOutEvent, event.dispatch handler, webhook fan-out, subscribed endpoints
 * WHAT:  For one domain event, creates a delivery + `webhook.deliver` job for each of the owner's enabled
 *        endpoints subscribed to that event type, in one transaction.
 * WHY:   The unique (endpoint, event) index makes a re-run of this job harmless.
 * WHERE: Registered below for JOB_KINDS.eventDispatch.
 */
export async function fanOutEvent(event: DomainEvent): Promise<void> {
  const endpoints = await db
    .select({ id: schema.webhookEndpoint.id })
    .from(schema.webhookEndpoint)
    .where(
      and(
        eq(schema.webhookEndpoint.userId, event.userId),
        eq(schema.webhookEndpoint.enabled, true),
        sql`${schema.webhookEndpoint.events} @> array[${event.type}]::text[]`,
      ),
    );
  if (endpoints.length === 0) return;
  const payload = eventEnvelope(event);
  await db.transaction(async (tx) => {
    for (const endpoint of endpoints) {
      await insertDelivery(tx, { endpointId: endpoint.id, userId: event.userId, eventId: event.id, eventType: event.type, payload });
    }
  });
}

registerHandler(JOB_KINDS.eventDispatch, domainEventSchema, fanOutEvent);
registerHandler(JOB_KINDS.webhookDeliver, deliverPayloadSchema, ({ deliveryId }) => deliverWebhook(deliveryId));
