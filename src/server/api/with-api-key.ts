import "server-only";
import { randomBytes } from "node:crypto";
import { requireApiUser, type ApiPrincipal } from "../api-auth";
import { serverEnv } from "../env";
import { hitRateLimit, type RateLimitResult } from "../rate-limit";
import { recordUsage, startTimer } from "../telemetry";
import { ApiError, apiErrors } from "./errors";

const RATE_WINDOW_SECONDS = 60;

export type ApiReply = { status: number; body: unknown; headers?: Record<string, string> };

export type ApiContext<Params> = { principal: ApiPrincipal; requestId: string; params: Params };

export type ApiHandler<Params> = (request: Request, context: ApiContext<Params>) => Promise<ApiReply>;

type RouteSegment<Params> = { params: Promise<Params> };

type Finished = { requestId: string; route: string; method: string; timer: ReturnType<typeof startTimer>; principal?: ApiPrincipal; rate?: RateLimitResult };

/**
 * SOURCE OF TRUTH KEYWORDS: withApiKey, public API wrapper, X-Request-Id, X-RateLimit headers, Retry-After, api_request usage
 * WHAT:  Wraps a /api/v1 route handler with API-key auth (401), a per-key rate limit (429 + Retry-After),
 *        a request id, X-RateLimit-* headers, the shared error shape, a 500 catch-all and a usage-ledger row.
 * WHY:   Every public endpoint must behave identically at the edges; handlers only return a reply or throw
 *        ApiError and never repeat auth, limits or logging.
 * WHERE: Every route handler under src/app/api/v1.
 */
export function withApiKey<Params = Record<string, never>>(route: string, handler: ApiHandler<Params>) {
  return async (request: Request, segment: RouteSegment<Params>): Promise<Response> => {
    const state: Finished = { requestId: newRequestId(), route, method: request.method, timer: startTimer() };
    try {
      const reply = await authorizeAndRun(request, segment, handler, state);
      return finish(reply, state);
    } catch (error) {
      return finish(errorReply(toApiError(error, state.requestId), state.requestId), state);
    }
  };
}

async function authorizeAndRun<Params>(request: Request, segment: RouteSegment<Params>, handler: ApiHandler<Params>, state: Finished): Promise<ApiReply> {
  if (!request.headers.has("authorization")) throw apiErrors.missingKey();
  const principal = await requireApiUser(request);
  if (!principal) throw apiErrors.invalidKey();
  state.principal = principal;
  const rate = await hitRateLimit(`api:${principal.apiKeyId}`, serverEnv.API_RATE_LIMIT_PER_MINUTE, RATE_WINDOW_SECONDS);
  state.rate = rate;
  if (!rate.allowed) throw apiErrors.rateLimited(secondsUntil(rate.resetAt));
  return handler(request, { principal, requestId: state.requestId, params: await segment.params });
}

function toApiError(error: unknown, requestId: string): ApiError {
  if (error instanceof ApiError) return error;
  console.error(`[api] ${requestId} unhandled error`, error);
  return apiErrors.internal();
}

/**
 * SOURCE OF TRUTH KEYWORDS: errorReply, ApiError to reply, Retry-After header
 * WHAT:  Turns an ApiError into a reply with the shared error body and a Retry-After header when set.
 * WHERE: withApiKey above, idempotency replays.
 */
export function errorReply(error: ApiError, requestId: string): ApiReply {
  const retryAfter = error.options.retryAfterSeconds;
  return { status: error.status, body: error.toBody(requestId), headers: retryAfter ? { "Retry-After": String(retryAfter) } : undefined };
}

function finish(reply: ApiReply, state: Finished): Response {
  recordUsage({
    op: "api_request",
    channel: "api",
    status: reply.status < 400 ? "ok" : "error",
    errorCode: reply.status < 400 ? null : errorCodeOf(reply.body),
    userId: state.principal?.userId ?? null,
    apiKeyId: state.principal?.apiKeyId ?? null,
    totalMs: state.timer.total(),
    meta: { route: state.route, method: state.method, status: reply.status },
  });
  const headers = new Headers({ "X-Request-Id": state.requestId, "Cache-Control": "no-store", ...rateHeaders(state.rate), ...reply.headers });
  if (reply.status === 204) return new Response(null, { status: 204, headers });
  return Response.json(reply.body, { status: reply.status, headers });
}

function rateHeaders(rate: RateLimitResult | undefined): Record<string, string> {
  if (!rate) return {};
  return {
    "X-RateLimit-Limit": String(rate.limit),
    "X-RateLimit-Remaining": String(rate.remaining),
    "X-RateLimit-Reset": String(Math.ceil(rate.resetAt.getTime() / 1000)),
  };
}

function errorCodeOf(body: unknown): string | null {
  if (typeof body !== "object" || body === null || !("error" in body)) return null;
  const { error } = body;
  if (typeof error !== "object" || error === null || !("code" in error)) return null;
  return typeof error.code === "string" ? error.code : null;
}

function secondsUntil(date: Date): number {
  return Math.max(1, Math.ceil((date.getTime() - Date.now()) / 1000));
}

export function newRequestId(): string {
  return `req_${randomBytes(12).toString("hex")}`;
}
