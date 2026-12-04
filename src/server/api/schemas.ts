import "server-only";
import { z } from "zod";
import { usageChannel } from "@/db/schema";
import { WEBHOOK_EVENT_TYPES } from "@/lib/events";
import { httpUrl } from "@/lib/validation";
import { API_ERROR_TYPES } from "./errors";

type ApiSchemaMeta = { id: string };

/**
 * SOURCE OF TRUTH KEYWORDS: apiSchemas, public API contract, Zod schemas, OpenAPI components, Summary object, list object
 * WHAT:  Zod schemas for every public API request and response, registered in a private registry that the
 *        OpenAPI document is generated from.
 * WHY:   Validation, response typing and the published contract come from the same definitions, so the
 *        docs can't drift from the code. A private registry keeps other features' schemas out of the spec.
 * WHERE: src/app/api/v1/*, src/server/api/openapi.ts, src/server/api/summaries.ts.
 */
export const apiRegistry = z.registry<ApiSchemaMeta>();

export const MAX_PAGE_SIZE = 100;
export const DEFAULT_PAGE_SIZE = 20;

export const createSummaryRequest = z
  .object({ url: httpUrl.meta({ description: "The article to summarize (http or https).", example: "https://example.com/blog/launch" }) })
  .meta({ description: "Body for POST /v1/summaries." })
  .register(apiRegistry, { id: "CreateSummaryRequest" });

export const listSummariesQuery = z.object({
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
  cursor: z.string().min(1).max(200).optional(),
});

export const summarySection = z
  .object({ label: z.string().meta({ example: "Main point" }), text: z.string() })
  .meta({ description: "One labelled sentence of a summary." })
  .register(apiRegistry, { id: "SummarySection" });

export const summaryObject = z
  .object({
    object: z.literal("summary"),
    id: z.uuid(),
    url: z.string().meta({ example: "https://example.com/blog/launch" }),
    title: z.string().nullable(),
    content: z.string().meta({ description: "The full summary, one sentence per line." }),
    sections: z.array(summarySection).meta({ description: "The summary split into labelled sentences." }),
    source: z.enum(usageChannel.enumValues).meta({ description: "Where the summary was created." }),
    created_at: z.iso.datetime(),
  })
  .meta({ description: "A saved article summary." })
  .register(apiRegistry, { id: "Summary" });

export const summaryList = z
  .object({
    object: z.literal("list"),
    data: z.array(summaryObject),
    has_more: z.boolean(),
    next_cursor: z.string().nullable().meta({ description: "Pass as `cursor` to fetch the next page. Null on the last page." }),
  })
  .meta({ description: "A page of summaries, newest first." })
  .register(apiRegistry, { id: "SummaryList" });

export const deletedSummary = z
  .object({ object: z.literal("summary"), id: z.uuid(), deleted: z.literal(true) })
  .register(apiRegistry, { id: "DeletedSummary" });

export const meObject = z
  .object({
    object: z.literal("user"),
    id: z.string(),
    name: z.string(),
    email: z.string(),
    plan: z.string(),
    api_key: z.object({ id: z.string(), name: z.string().nullable() }),
    usage: z.object({
      summaries: z.object({ used: z.number().int(), limit: z.number().int(), resets_at: z.iso.datetime() }),
    }),
    rate_limit: z.object({ requests_per_minute: z.number().int() }),
  })
  .meta({ description: "The account behind the API key, with today's usage." })
  .register(apiRegistry, { id: "Me" });

export const apiErrorObject = z
  .object({
    error: z.object({
      type: z.enum(API_ERROR_TYPES),
      code: z.string().meta({ example: "parameter_invalid" }),
      message: z.string(),
      param: z.string().optional(),
      request_id: z.string().meta({ example: "req_8f14e45fceea167a5a36dedd" }),
    }),
  })
  .meta({ description: "Every non-2xx response has this shape." })
  .register(apiRegistry, { id: "Error" });

export const webhookEvent = z
  .object({
    id: z.string().meta({ example: "evt_3b1f0c2a9d8e4f6a" }),
    object: z.literal("event"),
    type: z.enum(WEBHOOK_EVENT_TYPES),
    created_at: z.iso.datetime(),
    data: z.record(z.string(), z.unknown()).meta({ description: "The event's subject, e.g. the summary for summary.* events." }),
  })
  .meta({ description: "The JSON body POSTed to your webhook endpoint." })
  .register(apiRegistry, { id: "Event" });

export type SummaryObject = z.infer<typeof summaryObject>;
export type SummaryListObject = z.infer<typeof summaryList>;
export type MeObject = z.infer<typeof meObject>;
export type WebhookEventObject = z.infer<typeof webhookEvent>;
