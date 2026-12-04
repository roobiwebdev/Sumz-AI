import "server-only";
import { randomUUID } from "node:crypto";
import type { WebhookEventType } from "@/lib/events";
import { JOB_KINDS } from "./jobs/kinds";
import { enqueue, type DbExecutor } from "./jobs/queue";

export type DomainEvent = {
  id: string;
  type: WebhookEventType;
  userId: string;
  createdAt: string;
  data: Record<string, unknown>;
};

/**
 * SOURCE OF TRUTH KEYWORDS: emitEvent, domain events, outbox, event.dispatch, webhook fan-out
 * WHAT:  Records a domain event as an `event.dispatch` job in the caller's transaction.
 * WHY:   The outbox pattern: an event is delivered if and only if the change that caused it committed.
 *        The webhook module registers the `event.dispatch` handler that fans it out to endpoints.
 * WHERE: src/server/summaries.ts, imports.
 */
export async function emitEvent(
  executor: DbExecutor,
  event: { type: WebhookEventType; userId: string; data: Record<string, unknown> },
): Promise<void> {
  const payload: DomainEvent = { id: `evt_${randomUUID().replaceAll("-", "")}`, createdAt: new Date().toISOString(), ...event };
  await enqueue(JOB_KINDS.eventDispatch, payload, { executor, groupKey: `user:${event.userId}`, maxAttempts: 3 });
}
