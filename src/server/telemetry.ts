import "server-only";
import { eq } from "drizzle-orm";
import { after } from "next/server";
import { db, schema } from "@/db";
import type { UsageChannel, UsageOp } from "@/db/schema";
import { costMicros } from "./pricing";

/**
 * SOURCE OF TRUTH KEYWORDS: recordUsage, telemetry, usage ledger writes, startTimer, stage timings, finishUsage, domainOf
 * WHAT:  Writes rows to the usage_event ledger: fire-and-forget events, and pending rows that are finished
 *        later with tokens, cost and timings.
 * WHY:   Observability must never break the request it measures, so writes run after the response via
 *        `after()` and never throw. Raw article or chat text is never stored here.
 * WHERE: src/server/summaries.ts, chat, API and webhook modules.
 */
export type UsageDetails = {
  status: "ok" | "error";
  errorCode?: string | null;
  model?: string | null;
  inputTokens?: number;
  cachedTokens?: number;
  outputTokens?: number;
  reasoningTokens?: number;
  fetchMs?: number | null;
  extractMs?: number | null;
  llmMs?: number | null;
  totalMs?: number | null;
  domain?: string | null;
  meta?: Record<string, string | number | boolean | null>;
};

export type UsageEvent = UsageDetails & {
  op: UsageOp;
  channel: UsageChannel;
  userId?: string | null;
  apiKeyId?: string | null;
};

function withCost<Details extends UsageDetails>(details: Details) {
  const tokens = {
    inputTokens: details.inputTokens ?? 0,
    cachedTokens: details.cachedTokens ?? 0,
    outputTokens: details.outputTokens ?? 0,
  };
  return { ...details, ...tokens, costMicros: details.model ? costMicros(details.model, tokens) : 0 };
}

async function insertUsage(event: UsageEvent): Promise<void> {
  try {
    await db.insert(schema.usageEvent).values(withCost(event));
  } catch (error) {
    console.error("[telemetry] insert failed", error);
  }
}

export function recordUsage(event: UsageEvent): void {
  after(() => insertUsage(event));
}

export async function recordUsageNow(event: UsageEvent): Promise<void> {
  await insertUsage(event);
}

export async function finishUsage(eventId: string, details: UsageDetails): Promise<void> {
  try {
    await db.update(schema.usageEvent).set(withCost(details)).where(eq(schema.usageEvent.id, eventId));
  } catch (error) {
    console.error("[telemetry] finish failed", error);
  }
}

export function startTimer() {
  const started = performance.now();
  let mark = started;
  return {
    lap(): number {
      const now = performance.now();
      const elapsed = Math.round(now - mark);
      mark = now;
      return elapsed;
    },
    total(): number {
      return Math.round(performance.now() - started);
    },
  };
}

export function domainOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}
