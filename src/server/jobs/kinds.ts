/**
 * SOURCE OF TRUTH KEYWORDS: JOB_KINDS, job kind names, event.dispatch, summary.embed, import.item, webhook.deliver
 * WHAT:  The name of every background job kind.
 * WHY:   Producers and handlers live in different modules; one constant keeps their spelling in step.
 * WHERE: enqueue() callers and registerHandler() calls.
 */
export const JOB_KINDS = {
  eventDispatch: "event.dispatch",
  webhookDeliver: "webhook.deliver",
  summaryEmbed: "summary.embed",
  importItem: "import.item",
} as const;
