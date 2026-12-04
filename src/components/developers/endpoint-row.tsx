"use client";

import { Eye, EyeOff, Pencil, RefreshCw, Send, Trash2 } from "lucide-react";
import { useOptimistic, useState } from "react";
import {
  deleteEndpointAction,
  disableEndpointAction,
  enableEndpointAction,
  revealSecretAction,
  rotateSecretAction,
  sendTestEventAction,
  updateEndpointAction,
} from "@/app/app/developers/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WEBHOOK_EVENT_TYPES } from "@/lib/events";
import type { EndpointView } from "@/server/webhooks/endpoints";
import { ActionMenu, type MenuAction } from "./action-menu";
import { ConfirmDialog, Modal } from "./dialog";
import { EndpointForm, type EndpointDraft } from "./endpoint-form";
import { CopyField, Notice, When } from "./primitives";
import { Switch } from "./switch";
import { useAction } from "./use-action";

type Dialog = "edit" | "rotate" | "delete" | null;

function toDraft(endpoint: EndpointView): EndpointDraft {
  return { url: endpoint.url, description: endpoint.description ?? "", events: endpoint.events.filter(isKnownEvent) };
}

function isKnownEvent(value: string): value is EndpointDraft["events"][number] {
  return WEBHOOK_EVENT_TYPES.some((type) => type === value);
}

/**
 * SOURCE OF TRUTH KEYWORDS: EndpointRow, webhook endpoint row, enable switch, rotate secret, reveal secret, send test event, delete endpoint
 * WHAT:  One webhook endpoint: URL, status badge, subscribed events, an enable switch and a menu with send test,
 *        edit, reveal/hide secret, rotate secret and delete (the last two behind a confirmation).
 * WHERE: WebhooksPanel.
 */
export function EndpointRow({ endpoint }: { endpoint: EndpointView }) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const { pending, notice, run } = useAction();
  const [enabled, setEnabled] = useOptimistic(endpoint.enabled);
  const closeDialog = () => setDialog(null);

  function toggleEnabled() {
    const next = !enabled;
    run(
      () => {
        setEnabled(next);
        return next ? enableEndpointAction(endpoint.id) : disableEndpointAction(endpoint.id);
      },
      () => (next ? "Endpoint enabled." : "Endpoint disabled."),
    );
  }

  const actions: MenuAction[] = [
    { label: "Send test event", icon: Send, disabled: pending || !enabled, onSelect: () => run(() => sendTestEventAction(endpoint.id), () => "Test event queued. Watch the delivery log.") },
    { label: "Edit endpoint", icon: Pencil, onSelect: () => setDialog("edit") },
    secret
      ? { label: "Hide secret", icon: EyeOff, onSelect: () => setSecret(null) }
      : { label: "Reveal secret", icon: Eye, disabled: pending, onSelect: () => run(() => revealSecretAction(endpoint.id), (value) => void setSecret(value)) },
    { label: "Rotate secret", icon: RefreshCw, onSelect: () => setDialog("rotate") },
    { label: "Delete endpoint", icon: Trash2, danger: true, onSelect: () => setDialog("delete") },
  ];

  return (
    <li className="p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="min-w-0 font-mono text-sm break-all text-foreground">{endpoint.url}</p>
            <StatusBadge endpoint={endpoint} />
          </div>
          {endpoint.description ? <p className="mt-1 text-sm text-muted">{endpoint.description}</p> : null}
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Subscribed events">
            {endpoint.events.map((event) => (
              <li key={event}>
                <Badge className="font-mono">{event}</Badge>
              </li>
            ))}
          </ul>
          <EndpointNotes endpoint={endpoint} />
          {secret ? <RevealedSecret secret={secret} onHide={() => setSecret(null)} /> : null}
          {dialog === null ? <Notice notice={notice} /> : null}
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          <Switch checked={enabled} label={enabled ? "Disable endpoint" : "Enable endpoint"} disabled={pending} onToggle={toggleEnabled} />
          <ActionMenu label={`Actions for ${endpoint.url}`} actions={actions} />
        </div>
      </div>

      <Modal open={dialog === "edit"} onClose={closeDialog} size="lg" title="Edit endpoint">
        <EndpointForm
          idPrefix={`edit-${endpoint.id}`}
          initial={toDraft(endpoint)}
          submitLabel="Save changes"
          pending={pending}
          onCancel={closeDialog}
          onSubmit={(draft) =>
            run(
              () => updateEndpointAction(endpoint.id, draft),
              () => {
                closeDialog();
                return "Endpoint updated.";
              },
            )
          }
        />
        <Notice notice={notice} />
      </Modal>
      <ConfirmDialog
        open={dialog === "rotate"}
        onClose={closeDialog}
        title="Rotate signing secret?"
        description="A new secret signs deliveries from now on. The old one keeps working for 24 hours so you can deploy the new one."
        confirmLabel="Rotate secret"
        pending={pending}
        onConfirm={() =>
          run(
            () => rotateSecretAction(endpoint.id),
            ({ secret: next }) => {
              setSecret(next);
              closeDialog();
              return "New secret created. Update your receiver within 24 hours.";
            },
          )
        }
      >
        <Notice notice={notice} className="mt-0 mb-4" />
      </ConfirmDialog>
      <ConfirmDialog
        open={dialog === "delete"}
        onClose={closeDialog}
        title="Delete this endpoint?"
        description={
          <>
            <span className="font-mono break-all text-foreground">{endpoint.url}</span> stops receiving events and its delivery log is removed. This can’t
            be undone.
          </>
        }
        confirmLabel="Delete endpoint"
        pending={pending}
        onConfirm={() => run(() => deleteEndpointAction(endpoint.id), closeDialog)}
      >
        <Notice notice={notice} className="mt-0 mb-4" />
      </ConfirmDialog>
    </li>
  );
}

function StatusBadge({ endpoint }: { endpoint: EndpointView }) {
  if (!endpoint.enabled) return <Badge tone="danger">Disabled</Badge>;
  if (endpoint.failureCount > 0) return <Badge tone="brand">Failing · {endpoint.failureCount}</Badge>;
  return <Badge tone="success">Active</Badge>;
}

function EndpointNotes({ endpoint }: { endpoint: EndpointView }) {
  return (
    <>
      {endpoint.disabledReason && !endpoint.enabled ? <p className="mt-3 text-xs text-danger">{endpoint.disabledReason}</p> : null}
      {endpoint.rotatingUntil ? (
        <p className="mt-3 text-xs text-brand">
          Secret rotated. The previous secret also signs deliveries until <When date={endpoint.rotatingUntil} />.
        </p>
      ) : null}
    </>
  );
}

function RevealedSecret({ secret, onHide }: { secret: string; onHide: () => void }) {
  return (
    <div className="mt-4 max-w-xl">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <p className="font-mono text-[11px] tracking-wider text-subtle uppercase">Signing secret</p>
        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={onHide}>
          <EyeOff className="size-3.5" aria-hidden /> Hide
        </Button>
      </div>
      <CopyField value={secret} label="signing secret" />
    </div>
  );
}
