import "server-only";
import { and, count, eq, gte, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { UsageChannel, UsageOp } from "@/db/schema";
import { serverEnv } from "./env";

/**
 * SOURCE OF TRUTH KEYWORDS: quota, daily limit, usageToday, reserveQuota, startOfUtcDay, allowance, quota race
 * WHAT:  Daily allowances counted from the usage ledger, and an atomic reservation that inserts a pending
 *        ledger row only while the user is under their cap.
 * WHY:   Counting summary rows let deleting a summary refund quota, and count-then-insert let two parallel
 *        requests both slip under the cap. A per-user advisory lock inside one transaction closes both.
 * WHERE: src/server/summaries.ts, chat route, import worker, the /app usage meter.
 */
export type QuotaOp = Extract<UsageOp, "summarize" | "chat">;

const DAILY_LIMIT: Record<QuotaOp, () => number> = {
  summarize: () => serverEnv.SUMMARY_DAILY_LIMIT,
  chat: () => serverEnv.CHAT_DAILY_LIMIT,
};

export function startOfUtcDay(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function countedToday(userId: string, op: QuotaOp) {
  return and(
    eq(schema.usageEvent.userId, userId),
    eq(schema.usageEvent.op, op),
    inArray(schema.usageEvent.status, ["pending", "ok"]),
    gte(schema.usageEvent.at, startOfUtcDay()),
  );
}

export async function usageToday(userId: string, op: QuotaOp = "summarize"): Promise<{ used: number; limit: number }> {
  const [row] = await db.select({ value: count() }).from(schema.usageEvent).where(countedToday(userId, op));
  return { used: row?.value ?? 0, limit: DAILY_LIMIT[op]() };
}

export type Reservation = { ok: true; eventId: string } | { ok: false; limit: number };

export async function reserveQuota(input: {
  userId: string;
  op: QuotaOp;
  channel: UsageChannel;
  apiKeyId?: string | null;
  domain?: string | null;
}): Promise<Reservation> {
  const limit = DAILY_LIMIT[input.op]();
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`quota:${input.op}:${input.userId}`}))`);
    const [row] = await tx.select({ value: count() }).from(schema.usageEvent).where(countedToday(input.userId, input.op));
    if ((row?.value ?? 0) >= limit) return { ok: false, limit };
    const [event] = await tx
      .insert(schema.usageEvent)
      .values({ ...input, status: "pending" })
      .returning({ id: schema.usageEvent.id });
    if (!event) throw new Error("quota reservation insert returned no row");
    return { ok: true, eventId: event.id };
  });
}
