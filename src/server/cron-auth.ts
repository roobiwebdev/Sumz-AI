import "server-only";
import { timingSafeEqual } from "node:crypto";
import { serverEnv } from "./env";

/**
 * SOURCE OF TRUTH KEYWORDS: isCronRequest, CRON_SECRET, cron auth, bearer secret, Vercel Cron, timingSafeEqual
 * WHAT:  True when a request carries `Authorization: Bearer $CRON_SECRET`.
 * WHY:   Vercel Cron sends the secret as a bearer token; comparing in constant time avoids leaking it
 *        through response timing. With no secret configured every request is refused.
 * WHERE: src/app/api/jobs/run/route.ts, src/app/api/cron/daily/route.ts.
 */
export function isCronRequest(request: Request): boolean {
  const secret = serverEnv.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
