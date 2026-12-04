import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { ApiPrincipal } from "../api-auth";
import { serverEnv } from "../env";
import { usageToday } from "../quota";
import { apiErrors } from "./errors";
import type { MeObject } from "./schemas";
import { nextUtcMidnight } from "./summaries";

/**
 * SOURCE OF TRUTH KEYWORDS: describeApiUser, GET /v1/me, account info, today's usage, rate limit info
 * WHAT:  The account behind an API key with today's summary usage and the per-minute request limit.
 * WHY:   Lets an integration check which account a key belongs to and how much quota is left before a batch.
 * WHERE: GET /api/v1/me.
 */
export async function describeApiUser(principal: ApiPrincipal): Promise<MeObject> {
  const [row] = await db
    .select({ id: schema.user.id, name: schema.user.name, email: schema.user.email, plan: schema.user.plan })
    .from(schema.user)
    .where(eq(schema.user.id, principal.userId));
  if (!row) throw apiErrors.invalidKey();
  const usage = await usageToday(principal.userId);
  return {
    object: "user",
    id: row.id,
    name: row.name,
    email: row.email,
    plan: row.plan,
    api_key: { id: principal.apiKeyId, name: principal.keyName },
    usage: { summaries: { used: usage.used, limit: usage.limit, resets_at: nextUtcMidnight().toISOString() } },
    rate_limit: { requests_per_minute: serverEnv.API_RATE_LIMIT_PER_MINUTE },
  };
}
