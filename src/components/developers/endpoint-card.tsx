"use client";

import { Eye, EyeOff, Pencil, Power, RefreshCw, Send, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  deleteEndpointAction,
  disableEndpointAction,
  enableEndpointAction,
  revealSecretAction,
  rotateSecretAction,
  sendTestEventAction,
  updateEndpointAction,
} from "@/app/app/developers/actions";
import { Button } from "@/components/ui/button";
import { WEBHOOK_EVENT_TYPES } from "@/lib/events";
import type { EndpointView } from "@/server/webhooks/endpoints";
import { ConfirmButton } from "./confirm-button";
import { EndpointForm, type EndpointDraft } from "./endpoint-form";
import { Chip, CopyField, Notice, When } from "./primitives";
import { useAction } from "./use-action";

function toDraft(endpoint: EndpointView): EndpointDraft {
  return { url: endpoint.url, description: endpoint.description ?? "", events: endpoint.events.filter(isKnownEvent) };
}

function isKnownEvent(value: string): value is EndpointDraft["events"][number] {
  return WEBHOOK_EVENT_TYPES.some((type) => type === value);
}

/**
 * SOURCE OF TRUTH KEYWORDS: EndpointCard, webhook endpoint card, rotate secret, reveal secret, send test event, enable disable endpoint
 * WHAT:  One webhook endpoint with its status, events and every action: edit, enable/disable, send a test
 *        event, reveal or rotate the signing secret, delete.
 * WHERE: WebhooksPanel.
 */
export function EndpointCard({ endpoint }: { endpoint: EndpointView }) {
  const [editing, setEditing] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);
  const { pending, notice, run } = useAction();

  if (editing) {
    return (
      <li className="rounded-2xl border border-border-strong bg-background/40 p-4">
        <EndpointForm
          idPrefix={`edit-${endpoint.id}`}
          initial={toDraft(endpoint)}
          submitLabel="Save changes"
          pending={pending}
          onCancel={() => setEditing(false)}
          onSubmit={(draft) =>
            run(
              () => updateEndpointAction(endpoint.id, draft),
              () => {
                setEditing(false);
                return "Endpoint updated.";
              },
            )
          }
        />
        <Notice notice={notice} />
      </li>
    );
  }

  return (
    <li className="rounded-2xl border border-border bg-background/40 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-sm break-all text-foreground">{endpoint.url}</p>
          {endpoint.description ? <p className="mt-1 text-sm text-muted">{endpoint.description}</p> : null}
        </div>
        <StatusChip endpoint={endpoint} />
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {endpoint.events.map((event) => (
          <Chip key={event} tone="neutral" className="font-mono">
            {event}
          </Chip>
        ))}
      </div>

      {endpoint.disabledReason && !endpoint.enabled ? <p className="mt-3 text-xs text-danger">{endpoint.disabledReason}</p> : null}
      {endpoint.rotatingUntil ? (
        <p className="mt-3 text-xs text-brand">
          Secret rotated. The previous secret also signs deliveries until <When date={endpoint.rotatingUntil} />.
        </p>
      ) : null}

      {secret ? (
        <div className="mt-4">
          <p className="mb-1.5 text-xs text-subtle">Signing secret</p>
          <CopyField value={secret} label="signing secret" />
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-1">
        <ActionButton icon={Send} label="Send test" disabled={pending || !endpoint.enabled} onClick={() => run(() => sendTestEventAction(endpoint.id), () => "Test event queued. Watch the delivery log.")} />
        <ActionButton icon={Pencil} label="Edit" disabled={pending} onClick={() => setEditing(true)} />
        {endpoint.enabled ? (
          <ActionButton icon={Power} label="Disable" disabled={pending} onClick={() => run(() => disableEndpointAction(endpoint.id), () => "Endpoint disabled.")} />
        ) : (
          <ActionButton icon={Power} label="Enable" disabled={pending} onClick={() => run(() => enableEndpointAction(endpoint.id), () => "Endpoint enabled.")} />
        )}
        {secret ? (
          <ActionButton icon={EyeOff} label="Hide secret" onClick={() => setSecret(null)} />
        ) : (
          <ActionButton icon={Eye} label="Reveal secret" disabled={pending} onClick={() => run(() => revealSecretAction(endpoint.id), (value) => void setSecret(value))} />
        )}
        <ConfirmButton
          label={
            <>
              <RefreshCw className="size-4" aria-hidden /> Rotate secret
            </>
          }
          confirmLabel="Rotate"
          prompt="Old secret works 24 more hours."
          disabled={pending}
          onConfirm={() =>
            run(
              () => rotateSecretAction(endpoint.id),
              ({ secret: next }) => {
                setSecret(next);
                return "New secret created. Update your receiver within 24 hours.";
              },
            )
          }
        />
        <ConfirmButton
          label={
            <>
              <Trash2 className="size-4" aria-hidden /> Delete
            </>
          }
          confirmLabel="Delete"
          prompt="Delete endpoint and its log?"
          disabled={pending}
          onConfirm={() => run(() => deleteEndpointAction(endpoint.id))}
        />
      </div>
      <Notice notice={notice} />
    </li>
  );
}

function StatusChip({ endpoint }: { endpoint: EndpointView }) {
  if (!endpoint.enabled) return <Chip tone="danger">Disabled</Chip>;
  if (endpoint.failureCount > 0) return <Chip tone="warning">Failing · {endpoint.failureCount}</Chip>;
  return <Chip tone="success">Enabled</Chip>;
}

function ActionButton({ icon: Icon, label, onClick, disabled }: { icon: React.ComponentType<{ className?: string }>; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <Button variant="ghost" size="sm" className="h-8 px-3" onClick={onClick} disabled={disabled}>
      <Icon className="size-4" aria-hidden />
      {label}
    </Button>
  );
}
