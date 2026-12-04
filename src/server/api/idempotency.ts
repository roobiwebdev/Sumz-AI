import "server-only";
import { createHash } from "node:crypto";
import { and, eq, lt } from "drizzle-orm";
import { db, schema } from "@/db";
import { ApiError } from "./errors";
import { errorReply, type ApiReply } from "./with-api-key";

const TTL_MS = 24 * 60 * 60 * 1000;
const ABANDONED_AFTER_MS = 2 * 60 * 1000;
const MAX_KEY_LENGTH = 255;
const UNSTORED_STATUSES = new Set([409, 429]);

export type IdempotentRequest = {
  apiKeyId: string;
  key: string | null;
  fingerprint: unknown;
  requestId: string;
};

/**
 * SOURCE OF TRUTH KEYWORDS: withIdempotency, Idempotency-Key, idempotent replay, request fingerprint, 409 in flight, 422 reused key
 * WHAT:  Runs a POST at most once per (API key, Idempotency-Key) for 24 hours and replays the stored response
 *        on retries. Same key + different body is 422; a retry while the first call still runs is 409.
 * WHY:   Summaries cost quota and OpenAI tokens, so a client retrying after a timeout must not pay twice.
 *        5xx and 429 answers are not stored, so a retry after a transient failure can still succeed.
 * WHERE: POST /api/v1/summaries.
 */
export async function withIdempotency(request: IdempotentRequest, run: () => Promise<ApiReply>): Promise<ApiReply> {
  if (request.key === null) return run();
  const key = validKey(request.key);
  const requestHash = fingerprintHash(request.fingerprint);
  const claimed = await claim(request.apiKeyId, key, requestHash);
  if (claimed.kind === "existing") return replay(claimed.row, requestHash);
  return runAndStore(claimed.id, request.requestId, run);
}

function validKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_KEY_LENGTH || !/^[\x21-\x7e]+$/.test(trimmed)) {
    throw new ApiError(400, "idempotency_error", "idempotency_key_invalid", `Idempotency-Key must be 1–${MAX_KEY_LENGTH} printable ASCII characters.`, {
      param: "Idempotency-Key",
    });
  }
  return trimmed;
}

type Claim = { kind: "new"; id: string } | { kind: "existing"; row: typeof schema.idempotencyKey.$inferSelect };

async function claim(apiKeyId: string, key: string, requestHash: string, retries = 1): Promise<Claim> {
  await db.delete(schema.idempotencyKey).where(and(eq(schema.idempotencyKey.apiKeyId, apiKeyId), lt(schema.idempotencyKey.expiresAt, new Date())));
  const [inserted] = await db
    .insert(schema.idempotencyKey)
    .values({ apiKeyId, key, requestHash, expiresAt: new Date(Date.now() + TTL_MS) })
    .onConflictDoNothing()
    .returning({ id: schema.idempotencyKey.id });
  if (inserted) return { kind: "new", id: inserted.id };
  const [row] = await db.select().from(schema.idempotencyKey).where(and(eq(schema.idempotencyKey.apiKeyId, apiKeyId), eq(schema.idempotencyKey.key, key)));
  if (row && !isAbandoned(row)) return { kind: "existing", row };
  if (retries <= 0) throw inFlight();
  if (row) await db.delete(schema.idempotencyKey).where(eq(schema.idempotencyKey.id, row.id));
  return claim(apiKeyId, key, requestHash, retries - 1);
}

function isAbandoned(row: typeof schema.idempotencyKey.$inferSelect): boolean {
  return row.status === "in_progress" && Date.now() - row.createdAt.getTime() > ABANDONED_AFTER_MS;
}

function replay(row: typeof schema.idempotencyKey.$inferSelect, requestHash: string): ApiReply {
  if (row.requestHash !== requestHash) {
    throw new ApiError(422, "idempotency_error", "idempotency_key_reused", "This Idempotency-Key was already used with a different request body.", {
      param: "Idempotency-Key",
    });
  }
  if (row.status === "in_progress" || row.responseStatus === null) throw inFlight();
  return { status: row.responseStatus, body: row.responseBody, headers: { "Idempotent-Replayed": "true" } };
}

function inFlight(): ApiError {
  return new ApiError(409, "idempotency_error", "idempotency_key_in_use", "A request with this Idempotency-Key is still being processed. Retry shortly.", {
    param: "Idempotency-Key",
    retryAfterSeconds: 2,
  });
}

async function runAndStore(id: string, requestId: string, run: () => Promise<ApiReply>): Promise<ApiReply> {
  let reply: ApiReply;
  try {
    reply = await run();
  } catch (error) {
    if (!(error instanceof ApiError) || error.status >= 500) {
      await release(id);
      throw error;
    }
    reply = errorReply(error, requestId);
  }
  if (reply.status >= 500 || UNSTORED_STATUSES.has(reply.status)) await release(id);
  else await db.update(schema.idempotencyKey).set({ status: "completed", responseStatus: reply.status, responseBody: reply.body }).where(eq(schema.idempotencyKey.id, id));
  return reply;
}

async function release(id: string): Promise<void> {
  await db.delete(schema.idempotencyKey).where(eq(schema.idempotencyKey.id, id));
}

function fingerprintHash(value: unknown): string {
  return createHash("sha256").update(canonicalJson(value)).digest("hex");
}

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value).sort(([a], [b]) => a.localeCompare(b));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}
