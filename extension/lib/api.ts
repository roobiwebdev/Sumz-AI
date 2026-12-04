import type { z } from "zod";
import { APP_URL } from "./config";
import {
  disconnectResponseSchema,
  extensionErrorSchema,
  meResponseSchema,
  recentResponseSchema,
  summarizeResponseSchema,
  type ExtensionErrorCode,
  type MeResponse,
  type RecentResponse,
  type SummarizeRequest,
  type SummarizeResponse,
} from "./contract";

/**
 * SOURCE OF TRUTH KEYWORDS: SumzApiError, sumzApi, summarize, me, recent, disconnect, extension API client, network error
 * WHAT:  The extension's typed client for /api/extension/*. Every response is validated against the shared
 *        contract; failures become a SumzApiError with the server's stable `code`.
 * WHY:   The panel renders by error code (quota, signed out, unreadable page) instead of parsing messages.
 * WHERE: extension/components/use-*.ts.
 */
export class SumzApiError extends Error {
  constructor(
    readonly code: ExtensionErrorCode | "network_error",
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export const sumzApi = {
  summarize: (key: string, body: SummarizeRequest) => request(key, "/api/extension/summarize", summarizeResponseSchema, { method: "POST", body }),
  me: (key: string): Promise<MeResponse> => request(key, "/api/extension/me", meResponseSchema),
  recent: (key: string): Promise<RecentResponse> => request(key, "/api/extension/recent", recentResponseSchema),
  disconnect: (key: string) => request(key, "/api/extension/disconnect", disconnectResponseSchema, { method: "POST" }),
};

export type { SummarizeResponse };

async function request<T>(key: string, path: string, schema: z.ZodType<T>, init: { method?: "GET" | "POST"; body?: unknown } = {}): Promise<T> {
  const response = await send(key, path, init);
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) throw toApiError(payload, response.status);
  const parsed = schema.safeParse(payload);
  if (!parsed.success) throw new SumzApiError("internal_error", "Sumz sent a reply this version of the extension doesn't understand. Update the extension.", response.status);
  return parsed.data;
}

async function send(key: string, path: string, init: { method?: "GET" | "POST"; body?: unknown }): Promise<Response> {
  try {
    return await fetch(`${APP_URL}${path}`, {
      method: init.method ?? "GET",
      headers: { Authorization: `Bearer ${key}`, ...(init.body ? { "Content-Type": "application/json" } : {}) },
      body: init.body ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new SumzApiError("network_error", "Can't reach Sumz. Check your connection and try again.", 0);
  }
}

function toApiError(payload: unknown, status: number): SumzApiError {
  const parsed = extensionErrorSchema.safeParse(payload);
  if (parsed.success) return new SumzApiError(parsed.data.error.code, parsed.data.error.message, status);
  return new SumzApiError("internal_error", "Sumz had a problem. Try again in a moment.", status);
}
