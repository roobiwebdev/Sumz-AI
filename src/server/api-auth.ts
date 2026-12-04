import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { auth } from "./auth";

export type ApiPrincipal = { userId: string; apiKeyId: string; keyName: string | null };

/**
 * SOURCE OF TRUTH KEYWORDS: requireApiUser, API key auth, bearer token, verifyApiKey, ApiPrincipal, banned user
 * WHAT:  Resolves `Authorization: Bearer sumz_live_…` to the owning user and key, or null.
 * WHY:   The public API and the browser extension authenticate with API keys, not cookies. Keys of banned
 *        users stop working immediately. The caller decides the 401 response shape.
 * WHERE: Public API handler wrapper (withApiKey), extension endpoints.
 */
export async function requireApiUser(request: Request): Promise<ApiPrincipal | null> {
  const key = bearerToken(request);
  if (!key) return null;
  const result = await auth.api.verifyApiKey({ body: { key } });
  if (!result.valid || !result.key) return null;
  if (await isBanned(result.key.referenceId)) return null;
  return { userId: result.key.referenceId, apiKeyId: result.key.id, keyName: result.key.name };
}

function bearerToken(request: Request): string | null {
  const header = request.headers.get("authorization") ?? "";
  const match = header.match(/^Bearer\s+(\S+)$/i);
  return match?.[1] ?? null;
}

async function isBanned(userId: string): Promise<boolean> {
  const [row] = await db
    .select({ banned: schema.user.banned, banExpires: schema.user.banExpires })
    .from(schema.user)
    .where(eq(schema.user.id, userId));
  if (!row) return true;
  return Boolean(row.banned) && (!row.banExpires || row.banExpires > new Date());
}
