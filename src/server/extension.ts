import "server-only";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { db, schema } from "@/db";
import { EXTENSION_KEY_NAME, EXTENSION_RECENT_LIMIT, type ExtensionSummary, type MeResponse } from "@/lib/extension-contract";
import { splitSummary } from "@/lib/summary-sections";
import { auth } from "./auth";
import { usageToday } from "./quota";
import { listSummaries, type SummaryItem } from "./summaries";

/**
 * SOURCE OF TRUTH KEYWORDS: connectExtension, revokeExtensionKey, extensionProfile, browser extension key, mint api key, revoke extension key, recentForExtension, toExtensionSummary
 * WHAT:  The extension's server-side services: mint its API key on connect, the signed-in profile, and
 *        summaries shaped for the side panel.
 * WHY:   The extension authenticates with an ordinary API key named "Browser extension". Each connect revokes
 *        the previous one, so a user has at most one live extension key; Disconnect deletes it (the key itself is
 *        the credential, so there is no session to call Better Auth's deleteApiKey with).
 * WHERE: src/app/extension/connect/actions.ts, src/app/api/extension/*.
 */
export async function connectExtension(userId: string): Promise<string> {
  await revokeExtensionKeys();
  const created = await auth.api.createApiKey({ body: { name: EXTENSION_KEY_NAME, userId } });
  return created.key;
}

async function revokeExtensionKeys(): Promise<void> {
  const requestHeaders = await headers();
  const { apiKeys } = await auth.api.listApiKeys({ headers: requestHeaders });
  const previous = apiKeys.filter((key) => key.name === EXTENSION_KEY_NAME);
  await Promise.all(previous.map((key) => auth.api.deleteApiKey({ body: { keyId: key.id }, headers: requestHeaders })));
}

export async function revokeExtensionKey(userId: string, apiKeyId: string): Promise<boolean> {
  const removed = await db
    .delete(schema.apikey)
    .where(and(eq(schema.apikey.id, apiKeyId), eq(schema.apikey.referenceId, userId), eq(schema.apikey.name, EXTENSION_KEY_NAME)))
    .returning({ id: schema.apikey.id });
  return removed.length > 0;
}

export async function extensionProfile(userId: string): Promise<MeResponse | null> {
  const [user] = await db
    .select({ name: schema.user.name, email: schema.user.email })
    .from(schema.user)
    .where(eq(schema.user.id, userId));
  if (!user) return null;
  return { user, usage: await usageToday(userId) };
}

export async function recentForExtension(userId: string): Promise<ExtensionSummary[]> {
  const summaries = await listSummaries(userId, EXTENSION_RECENT_LIMIT);
  return summaries.map(toExtensionSummary);
}

export function toExtensionSummary(summary: SummaryItem): ExtensionSummary {
  return {
    id: summary.id,
    url: summary.url,
    title: summary.title,
    sections: splitSummary(summary.content),
    createdAt: summary.createdAt.toISOString(),
  };
}
