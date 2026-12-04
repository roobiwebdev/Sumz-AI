import "server-only";
import type { z } from "zod";
import { ApiError, apiErrors } from "./errors";

const MAX_BODY_BYTES = 16_384;

/**
 * SOURCE OF TRUTH KEYWORDS: readJsonBody, parseInput, request validation, Zod issues to API error, param
 * WHAT:  Reads a small JSON request body and validates any input against a Zod schema, turning the first
 *        issue into a 400 `parameter_invalid` error that names the offending `param`.
 * WHY:   Every /api/v1 input goes through Zod, and clients get the field name back instead of a stack trace.
 * WHERE: src/app/api/v1/*.
 */
export async function readJsonBody(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new ApiError(413, "invalid_request_error", "body_too_large", "The request body is too large.");
  if (text.trim() === "") return {};
  try {
    return JSON.parse(text);
  } catch {
    throw apiErrors.invalidJson();
  }
}

export function parseInput<Schema extends z.ZodType>(schema: Schema, value: unknown): z.infer<Schema> {
  const parsed = schema.safeParse(value);
  if (parsed.success) return parsed.data;
  const issue = parsed.error.issues[0];
  const param = issue?.path.map(String).join(".") || undefined;
  throw apiErrors.validation(issue ? `${param ? `${param}: ` : ""}${issue.message}` : "Invalid request.", param);
}
