import { z } from "zod";
import { httpUrl } from "./validation";

/**
 * SOURCE OF TRUTH KEYWORDS: extension contract, extension API, summarizeRequest, extensionError, connect message, sumz:connected, Zod schemas
 * WHAT:  The request, response and message shapes shared by the /api/extension/* routes, the connect page
 *        and the browser extension in /extension.
 * WHY:   The server and the extension ship separately; one Zod contract imported by both keeps them from
 *        drifting, and lets each side validate what it receives from the other.
 * WHERE: src/app/api/extension/*, src/components/extension/connect-panel.tsx, extension/lib/api.ts,
 *        extension/entrypoints/connect.content.ts.
 */
export const EXTENSION_MAX_TEXT_CHARS = 40_000;
export const EXTENSION_KEY_NAME = "Browser extension";
export const EXTENSION_RECENT_LIMIT = 5;

export const summarizeRequestSchema = z.object({
  url: httpUrl,
  title: z.string().trim().max(500).optional(),
  text: z.string().trim().min(1).max(EXTENSION_MAX_TEXT_CHARS).optional(),
});
export type SummarizeRequest = z.infer<typeof summarizeRequestSchema>;

const usageSchema = z.object({ used: z.number().int(), limit: z.number().int() });
export type ExtensionUsage = z.infer<typeof usageSchema>;

const sectionSchema = z.object({ label: z.string(), text: z.string() });

export const extensionSummarySchema = z.object({
  id: z.string(),
  url: z.string(),
  title: z.string().nullable(),
  sections: z.array(sectionSchema),
  createdAt: z.string(),
});
export type ExtensionSummary = z.infer<typeof extensionSummarySchema>;

export const summarizeResponseSchema = z.object({ summary: extensionSummarySchema, usage: usageSchema });
export type SummarizeResponse = z.infer<typeof summarizeResponseSchema>;

export const meResponseSchema = z.object({
  user: z.object({ name: z.string(), email: z.string() }),
  usage: usageSchema,
});
export type MeResponse = z.infer<typeof meResponseSchema>;

export const recentResponseSchema = z.object({ summaries: z.array(extensionSummarySchema) });
export type RecentResponse = z.infer<typeof recentResponseSchema>;

export const disconnectResponseSchema = z.object({ revoked: z.boolean() });

export const EXTENSION_ERROR_CODES = [
  "unauthorized",
  "invalid_request",
  "rate_limited",
  "quota_exceeded",
  "unsafe_url",
  "fetch_failed",
  "not_html",
  "no_text",
  "empty_summary",
  "ai_busy",
  "ai_unavailable",
  "not_configured",
  "internal_error",
] as const;
export type ExtensionErrorCode = (typeof EXTENSION_ERROR_CODES)[number];

export const extensionErrorSchema = z.object({
  error: z.object({ code: z.enum(EXTENSION_ERROR_CODES), message: z.string() }),
});
export type ExtensionError = z.infer<typeof extensionErrorSchema>;

/** Messages exchanged with window.postMessage on /extension/connect, page ⇄ extension content script. */
export const CONNECT_MESSAGE = {
  ping: "sumz:ping",
  ready: "sumz:ready",
  connected: "sumz:connected",
  stored: "sumz:stored",
} as const;

export const connectStateSchema = z.string().regex(/^[A-Za-z0-9_-]{16,128}$/);

export const connectedMessageSchema = z.object({
  type: z.literal(CONNECT_MESSAGE.connected),
  state: connectStateSchema,
  key: z.string().min(16).max(256),
});
export type ConnectedMessage = z.infer<typeof connectedMessageSchema>;

export const storedMessageSchema = z.object({
  type: z.literal(CONNECT_MESSAGE.stored),
  state: connectStateSchema,
  ok: z.boolean(),
});

export const readyMessageSchema = z.object({ type: z.literal(CONNECT_MESSAGE.ready) });
export const pingMessageSchema = z.object({ type: z.literal(CONNECT_MESSAGE.ping) });
