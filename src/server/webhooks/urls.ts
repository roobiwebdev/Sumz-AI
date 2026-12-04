import "server-only";
import { httpUrl } from "@/lib/validation";
import { isPublicUrl } from "../article";
import { integrations, serverEnv } from "../env";

export type EndpointUrlCheck = { ok: true; url: string } | { ok: false; error: string };

/**
 * SOURCE OF TRUTH KEYWORDS: checkEndpointUrl, webhook URL validation, https only, SSRF, private address, WEBHOOK_ALLOW_PRIVATE_URLS
 * WHAT:  Accepts a webhook endpoint URL only if it is a valid link to a public address (https in production).
 * WHY:   Deliveries are server-side POSTs to a user-chosen URL, the classic SSRF hole. The address is checked
 *        again on every delivery (DNS can change). The dev-only escape hatch lets a local receiver work.
 * WHERE: src/server/webhooks/endpoints.ts (create and update).
 */
export async function checkEndpointUrl(raw: string): Promise<EndpointUrlCheck> {
  const parsed = httpUrl.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Enter a valid URL." };
  const url = new URL(parsed.data);
  if (serverEnv.NODE_ENV === "production" && url.protocol !== "https:") return { ok: false, error: "Webhook URLs must use https." };
  if (integrations.privateWebhookUrls) return { ok: true, url: url.toString() };
  if (!(await isPublicUrl(url))) return { ok: false, error: "That URL points to a private or unsupported address (use port 80 or 443 on a public host)." };
  return { ok: true, url: url.toString() };
}
