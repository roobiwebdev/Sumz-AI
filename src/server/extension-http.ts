import "server-only";
import type { ExtensionErrorCode } from "@/lib/extension-contract";
import { requireApiUser, type ApiPrincipal } from "./api-auth";
import { hitRateLimit } from "./rate-limit";

const EXTENSION_ORIGIN = /^(chrome|moz)-extension:\/\/[a-z0-9-]+$/i;
const PREFLIGHT_MAX_AGE_SECONDS = 600;
const RATE_WINDOW_SECONDS = 60;

export type ExtensionRateLimit = { scope: string; perMinute: number };
type ExtensionHandler = (request: Request, principal: ApiPrincipal) => Promise<Response>;

/**
 * SOURCE OF TRUTH KEYWORDS: withExtensionAuth, extension CORS, extensionError, extensionJson, extensionPreflight, chrome-extension origin, moz-extension
 * WHAT:  The HTTP frame for every /api/extension/* route: CORS limited to browser-extension origins, API-key
 *        auth, a per-key rate limit and the `{ error: { code, message } }` error shape.
 * WHY:   The routes stay a few lines each, and no website origin can call these endpoints from a browser.
 * WHERE: src/app/api/extension/summarize, me and recent routes.
 */
export function withExtensionAuth(limit: ExtensionRateLimit, handler: ExtensionHandler) {
  return async (request: Request): Promise<Response> => {
    try {
      const principal = await requireApiUser(request);
      if (!principal) return extensionError(request, 401, "unauthorized", "Connect the extension to your Sumz account again.");
      const rate = await hitRateLimit(`extension:${limit.scope}:${principal.apiKeyId}`, limit.perMinute, RATE_WINDOW_SECONDS);
      if (!rate.allowed) {
        const retryAfter = Math.max(1, Math.ceil((rate.resetAt.getTime() - Date.now()) / 1000));
        return extensionError(request, 429, "rate_limited", "Too many requests. Wait a moment and try again.", { "Retry-After": String(retryAfter) });
      }
      return await handler(request, principal);
    } catch (error) {
      console.error("[extension]", error);
      return extensionError(request, 500, "internal_error", "Something went wrong on our side. Try again.");
    }
  };
}

export function extensionPreflight(request: Request): Response {
  if (!isExtensionOrigin(request.headers.get("origin"))) return new Response(null, { status: 403, headers: { Vary: "Origin" } });
  return new Response(null, {
    status: 204,
    headers: {
      ...corsHeaders(request),
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Max-Age": String(PREFLIGHT_MAX_AGE_SECONDS),
    },
  });
}

export function extensionJson(request: Request, body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { ...corsHeaders(request), "Cache-Control": "no-store" } });
}

export function extensionError(
  request: Request,
  status: number,
  code: ExtensionErrorCode,
  message: string,
  extraHeaders: Record<string, string> = {},
): Response {
  return Response.json(
    { error: { code, message } },
    { status, headers: { ...corsHeaders(request), "Cache-Control": "no-store", ...extraHeaders } },
  );
}

function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("origin");
  if (!isExtensionOrigin(origin)) return { Vary: "Origin" };
  return { "Access-Control-Allow-Origin": origin, Vary: "Origin" };
}

function isExtensionOrigin(origin: string | null): origin is string {
  return origin !== null && EXTENSION_ORIGIN.test(origin);
}
