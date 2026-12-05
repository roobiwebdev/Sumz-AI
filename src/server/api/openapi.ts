import "server-only";
import { z } from "zod";
import { WEBHOOK_EVENTS, WEBHOOK_EVENT_TYPES } from "@/lib/events";
import { apiRegistry, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "./schemas";

type JsonObject = Record<string, unknown>;

/** One `x-codeSamples` entry (Redocly / Fumadocs OpenAPI extension). */
export type OpenApiCodeSample = { id: string; lang: string; label: string; source: string };

/** Extra content for documentation renderers; the public /api/v1/openapi.json passes none. */
export type OpenApiDocumentOptions = {
  codeSamples?: (operationId: string) => OpenApiCodeSample[];
  responseExample?: (operationId: string) => unknown;
};

type DocsExtras = Required<OpenApiDocumentOptions>;

const NO_DOCS_EXTRAS: DocsExtras = { codeSamples: () => [], responseExample: () => undefined };

const ERROR_RESPONSES: Record<string, string> = {
  "400": "The request was malformed or a parameter is invalid.",
  "401": "The API key is missing, invalid or revoked.",
  "404": "The resource does not exist or belongs to another account.",
  "409": "A request with the same Idempotency-Key is still in flight.",
  "422": "The URL couldn't be summarized, or the Idempotency-Key was reused with a different body.",
  "429": "Rate limit or daily quota exceeded. Honour Retry-After.",
  "500": "Unexpected server error. Retry, and quote the request id.",
  "503": "The AI service is temporarily unavailable. Retry after Retry-After.",
};

const RATE_HEADERS: JsonObject = {
  "X-Request-Id": { description: "Unique id for this request; quote it to support.", schema: { type: "string" } },
  "X-RateLimit-Limit": { description: "Requests allowed per minute for this key.", schema: { type: "integer" } },
  "X-RateLimit-Remaining": { description: "Requests left in the current window.", schema: { type: "integer" } },
  "X-RateLimit-Reset": { description: "Unix time (seconds) when the window resets.", schema: { type: "integer" } },
};

/**
 * SOURCE OF TRUTH KEYWORDS: buildOpenApiDocument, OpenAPI 3.1, openapi.json, z.toJSONSchema, API spec, webhooks spec
 * WHAT:  The OpenAPI 3.1 document for the public API, with component schemas generated from the Zod schemas
 *        and the webhook events described under `webhooks`.
 * WHY:   Generated from the same schemas the routes validate with, so the spec can't drift; clients can
 *        feed it to code generators and Postman.
 *        `options` lets the docs attach the hand-written request samples (`x-codeSamples`) and sample responses.
 * WHERE: GET /api/v1/openapi.json, and the /docs API reference (src/server/docs/openapi.ts).
 */
export function buildOpenApiDocument(baseUrl: string, options: OpenApiDocumentOptions = {}): JsonObject {
  return {
    openapi: "3.1.0",
    info: {
      title: "Sumz AI API",
      version: "1.0.0",
      description: "Summarize articles, read and delete summaries, and receive webhook events. Human docs: /docs.",
    },
    servers: [{ url: `${baseUrl}/api` }],
    security: [{ bearerAuth: [] }],
    paths: paths({ ...NO_DOCS_EXTRAS, ...options }),
    webhooks: webhooks(),
    components: {
      schemas: componentSchemas(),
      securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "sumz_live_…" } },
      responses: Object.fromEntries(Object.entries(ERROR_RESPONSES).map(([status, description]) => [`Error${status}`, errorResponse(description)])),
    },
  };
}

function componentSchemas(): JsonObject {
  const { schemas } = z.toJSONSchema(apiRegistry, {
    uri: (id) => `#/components/schemas/${id}`,
    override: ({ jsonSchema }) => {
      if (jsonSchema.format === "date-time") delete jsonSchema.pattern;
    },
  });
  return Object.fromEntries(Object.entries(schemas).map(([id, schema]) => [id, withoutJsonSchemaIds(schema)]));
}

function withoutJsonSchemaIds(schema: JsonObject): JsonObject {
  return Object.fromEntries(Object.entries(schema).filter(([key]) => key !== "$schema" && key !== "$id"));
}

function ref(id: string): JsonObject {
  return { $ref: `#/components/schemas/${id}` };
}

function jsonContent(schema: JsonObject): JsonObject {
  return { "application/json": { schema } };
}

function errorResponse(description: string): JsonObject {
  return { description, headers: { "X-Request-Id": RATE_HEADERS["X-Request-Id"] }, content: jsonContent(ref("Error")) };
}

type OperationInput = { id: string; summary: string; description: string; ok: [string, string, string]; errors: string[]; extra?: JsonObject };

function operationWith(extras: DocsExtras) {
  return (input: OperationInput): JsonObject => {
    const samples = extras.codeSamples(input.id);
    return { ...operationObject(input, extras.responseExample(input.id)), ...(samples.length > 0 ? { "x-codeSamples": samples } : {}) };
  };
}

function okContent(schemaId: string, example: unknown): JsonObject {
  return { "application/json": { schema: ref(schemaId), ...(example === undefined ? {} : { example }) } };
}

function operationObject(input: OperationInput, example: unknown): JsonObject {
  const [status, description, schemaId] = input.ok;
  const errors = Object.fromEntries(input.errors.map((code) => [code, { $ref: `#/components/responses/Error${code}` }]));
  return {
    operationId: input.id,
    summary: input.summary,
    description: input.description,
    ...input.extra,
    responses: { [status]: { description, headers: RATE_HEADERS, content: okContent(schemaId, example) }, ...errors },
  };
}

const idParam = { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } };

function paths(extras: DocsExtras): JsonObject {
  const operation = operationWith(extras);
  return {
    "/v1/summaries": {
      post: operation({
        id: "createSummary",
        summary: "Create a summary",
        description: "Fetches the URL, summarizes it in three sentences and saves it. Counts against the daily summary quota. Supports Idempotency-Key.",
        ok: ["201", "The new summary.", "Summary"],
        errors: ["400", "401", "409", "422", "429", "500", "503"],
        extra: {
          parameters: [
            { name: "Idempotency-Key", in: "header", required: false, description: "Retry safely: the same key replays the first response for 24 hours.", schema: { type: "string", maxLength: 255 } },
          ],
          requestBody: { required: true, content: jsonContent(ref("CreateSummaryRequest")) },
        },
      }),
      get: operation({
        id: "listSummaries",
        summary: "List summaries",
        description: "Newest first, cursor-paginated.",
        ok: ["200", "A page of summaries.", "SummaryList"],
        errors: ["400", "401", "429", "500"],
        extra: {
          parameters: [
            { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: MAX_PAGE_SIZE, default: DEFAULT_PAGE_SIZE } },
            { name: "cursor", in: "query", description: "`next_cursor` from the previous page.", schema: { type: "string" } },
          ],
        },
      }),
    },
    "/v1/summaries/{id}": {
      get: operation({ id: "getSummary", summary: "Retrieve a summary", description: "Returns one summary. Unknown ids and other accounts' summaries both return 404.", ok: ["200", "The summary.", "Summary"], errors: ["401", "404", "429", "500"], extra: { parameters: [idParam] } }),
      delete: operation({
        id: "deleteSummary",
        summary: "Delete a summary",
        description: "Deletes the summary and emits `summary.deleted`. Deleting does not refund quota.",
        ok: ["200", "Deletion confirmation.", "DeletedSummary"],
        errors: ["401", "404", "429", "500"],
        extra: { parameters: [idParam] },
      }),
    },
    "/v1/me": {
      get: operation({ id: "getMe", summary: "Retrieve your account", description: "The account behind the key, with today's usage.", ok: ["200", "The account.", "Me"], errors: ["401", "429", "500"] }),
    },
  };
}

function webhooks(): JsonObject {
  const entries = WEBHOOK_EVENT_TYPES.map((type) => [
    type,
    {
      post: {
        summary: type,
        description: `${WEBHOOK_EVENTS[type]} Verify the Sumz-Signature header before trusting the body.`,
        requestBody: { content: jsonContent(ref("Event")) },
        responses: { "2XX": { description: "Acknowledge receipt. Any other status is retried (4xx except 408/429 are not)." } },
      },
    },
  ]);
  return Object.fromEntries(entries);
}
