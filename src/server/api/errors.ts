import "server-only";

export const API_ERROR_TYPES = [
  "invalid_request_error",
  "authentication_error",
  "rate_limit_error",
  "idempotency_error",
  "api_error",
] as const;

export type ApiErrorType = (typeof API_ERROR_TYPES)[number];

export type ApiErrorBody = {
  error: { type: ApiErrorType; code: string; message: string; param?: string; request_id: string };
};

/**
 * SOURCE OF TRUTH KEYWORDS: ApiError, API error shape, error type, error code, param, Stripe-style errors, retryAfter
 * WHAT:  A typed public-API error that withApiKey turns into `{ error: { type, code, message, param?, request_id } }`.
 * WHY:   Handlers throw one class and every endpoint answers with the same machine-readable shape and the
 *        right status, so client libraries can branch on `type`/`code` instead of parsing messages.
 * WHERE: src/server/api/*, src/app/api/v1/*.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly type: ApiErrorType,
    readonly code: string,
    message: string,
    readonly options: { param?: string; retryAfterSeconds?: number } = {},
  ) {
    super(message);
  }

  toBody(requestId: string): ApiErrorBody {
    const { param } = this.options;
    return { error: { type: this.type, code: this.code, message: this.message, ...(param ? { param } : {}), request_id: requestId } };
  }
}

export const apiErrors = {
  missingKey: () =>
    new ApiError(401, "authentication_error", "missing_api_key", "No API key provided. Send it as `Authorization: Bearer sumz_live_…`."),
  invalidKey: () => new ApiError(401, "authentication_error", "invalid_api_key", "The API key is invalid, revoked or expired."),
  rateLimited: (retryAfterSeconds: number) =>
    new ApiError(429, "rate_limit_error", "rate_limited", "Too many requests. Slow down and retry after the Retry-After interval.", {
      retryAfterSeconds,
    }),
  notFound: (what: string) => new ApiError(404, "invalid_request_error", "resource_missing", `No such ${what}.`, { param: "id" }),
  invalidJson: () => new ApiError(400, "invalid_request_error", "invalid_json", "The request body must be valid JSON."),
  validation: (message: string, param?: string) => new ApiError(400, "invalid_request_error", "parameter_invalid", message, { param }),
  internal: () => new ApiError(500, "api_error", "internal_error", "Something went wrong on our side. Retry, and contact support with the request id if it persists."),
};
