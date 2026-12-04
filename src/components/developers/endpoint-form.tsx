"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/cn";
import { WEBHOOK_EVENTS, WEBHOOK_EVENT_TYPES, type WebhookEventType } from "@/lib/events";

export type EndpointDraft = { url: string; description: string; events: WebhookEventType[] };

/**
 * SOURCE OF TRUTH KEYWORDS: EndpointForm, webhook endpoint form, event checkboxes, add endpoint, edit endpoint
 * WHAT:  URL, description and subscribed-events fields for creating or editing a webhook endpoint.
 * WHY:   Add and edit share one form so validation and event descriptions stay identical.
 * WHERE: WebhooksPanel (add dialog) and EndpointRow (edit dialog).
 */
export function EndpointForm({
  idPrefix,
  initial,
  submitLabel,
  pending,
  onSubmit,
  onCancel,
}: {
  idPrefix: string;
  initial: EndpointDraft;
  submitLabel: string;
  pending: boolean;
  onSubmit: (draft: EndpointDraft) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(initial);

  function toggle(type: WebhookEventType) {
    setDraft((d) => ({ ...d, events: d.events.includes(type) ? d.events.filter((e) => e !== type) : [...d.events, type] }));
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(draft);
      }}
    >
      <Field
        id={`${idPrefix}-url`}
        label="Endpoint URL"
        type="url"
        inputMode="url"
        placeholder="https://example.com/webhooks/sumz"
        value={draft.url}
        onChange={(e) => setDraft((d) => ({ ...d, url: e.target.value }))}
        required
      />
      <Field
        id={`${idPrefix}-description`}
        label="Description (optional)"
        placeholder="What this endpoint does"
        maxLength={200}
        value={draft.description}
        onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
      />
      <fieldset>
        <legend className="text-sm font-medium text-foreground/90">Events to send</legend>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {WEBHOOK_EVENT_TYPES.map((type) => {
            const checked = draft.events.includes(type);
            return (
              <label
                key={type}
                className={cn(
                  "flex min-w-0 cursor-pointer gap-3 rounded-xl border px-3 py-2.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand",
                  checked ? "border-brand/50 bg-brand/[0.07]" : "border-border bg-surface hover:border-border-strong",
                )}
              >
                <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-[var(--color-brand)]" checked={checked} onChange={() => toggle(type)} />
                <span className="min-w-0">
                  <code className="font-mono text-[13px] text-foreground">{type}</code>
                  <span className="mt-0.5 block text-xs text-muted">{WEBHOOK_EVENTS[type]}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={pending || draft.events.length === 0 || !draft.url.trim()}>
          {pending ? <Spinner className="size-4 border-on-brand border-r-transparent" /> : null}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
