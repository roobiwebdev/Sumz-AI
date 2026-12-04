/**
 * SOURCE OF TRUTH KEYWORDS: WEBHOOK_EVENTS, event types, summary.created, summary.deleted, import.completed
 * WHAT:  Every event type Sumz emits to webhooks, with a one-line description for the docs and settings UI.
 * WHY:   Endpoints subscribe to these names, the docs list them and the emitter is typed against them,
 *        so adding an event is one edit here.
 * WHERE: src/server/events.ts, webhook settings UI, API docs.
 */
export const WEBHOOK_EVENT_TYPES = ["summary.created", "summary.deleted", "import.completed"] as const;

export type WebhookEventType = (typeof WEBHOOK_EVENT_TYPES)[number];

export const WEBHOOK_EVENTS: Record<WebhookEventType, string> = {
  "summary.created": "A summary was created from the web app, API, extension or an import.",
  "summary.deleted": "A summary was deleted.",
  "import.completed": "A bulk import finished processing every item.",
};
