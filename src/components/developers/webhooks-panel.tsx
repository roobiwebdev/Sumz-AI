"use client";

import { Plus, ShieldCheck, Webhook } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { createEndpointAction } from "@/app/app/developers/actions";
import { Button } from "@/components/ui/button";
import type { EndpointView } from "@/server/webhooks/endpoints";
import { Modal } from "./dialog";
import { EndpointForm } from "./endpoint-form";
import { EndpointRow } from "./endpoint-row";
import { CopyField, DevSection, Notice } from "./primitives";
import { useAction } from "./use-action";

/**
 * SOURCE OF TRUTH KEYWORDS: WebhooksPanel, webhook endpoints UI, add endpoint, endpoint list, signing secret shown
 * WHAT:  The webhook endpoints card: lists endpoints and adds new ones in a dialog that shows the signing secret
 *        right after creation.
 * WHERE: /app/developers.
 */
export function WebhooksPanel({ endpoints, maxEndpoints }: { endpoints: EndpointView[]; maxEndpoints: number }) {
  const [adding, setAdding] = useState(false);
  const full = endpoints.length >= maxEndpoints;

  return (
    <DevSection
      id="webhooks"
      title="Webhook endpoints"
      description={
        <>
          Get a signed HTTPS POST when something happens in your account.{" "}
          <Link href="/docs/webhooks/verify-signatures" className="text-brand underline-offset-4 hover:underline">
            Verify signatures
          </Link>{" "}
          before trusting a payload.
        </>
      }
      action={
        <Button size="sm" onClick={() => setAdding(true)} disabled={full}>
          <Plus className="size-4" aria-hidden /> Add endpoint
        </Button>
      }
    >
      {endpoints.length === 0 ? (
        <EmptyEndpoints />
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border">
          {endpoints.map((endpoint) => (
            <EndpointRow key={endpoint.id} endpoint={endpoint} />
          ))}
        </ul>
      )}
      {full ? <p className="mt-3 text-xs text-subtle">You’ve reached the limit of {maxEndpoints} endpoints.</p> : null}
      <AddEndpointDialog open={adding} onClose={() => setAdding(false)} />
    </DevSection>
  );
}

function EmptyEndpoints() {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border-strong px-6 py-10 text-center">
      <span className="inline-flex size-11 items-center justify-center rounded-2xl border border-border bg-surface-raised text-brand">
        <Webhook className="size-5" aria-hidden />
      </span>
      <p className="mt-3 font-medium">No endpoints yet</p>
      <p className="mt-1 max-w-sm text-sm text-muted">Add an endpoint to get summary.created and other events pushed to your server.</p>
    </div>
  );
}

function AddEndpointDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [secret, setSecret] = useState<string | null>(null);
  const { pending, notice, run } = useAction();

  function close() {
    setSecret(null);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={close}
      size="lg"
      title={secret ? "Endpoint added" : "Add a webhook endpoint"}
      description={secret ? undefined : "Sumz will POST the events you pick to this URL, signed with a secret only you and Sumz know."}
    >
      {secret ? (
        <div role="status">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="size-4 text-brand" aria-hidden /> Signing secret
          </p>
          <p className="mt-1 text-sm text-muted">Store it with your receiver. You can reveal it again from the endpoint’s menu.</p>
          <div className="mt-3">
            <CopyField value={secret} label="signing secret" />
          </div>
          <div className="mt-6 flex justify-end">
            <Button size="sm" variant="secondary" onClick={close}>
              Done
            </Button>
          </div>
        </div>
      ) : (
        <>
          <EndpointForm
            idPrefix="new-endpoint"
            initial={{ url: "", description: "", events: ["summary.created"] }}
            submitLabel="Add endpoint"
            pending={pending}
            onCancel={close}
            onSubmit={(draft) => run(() => createEndpointAction(draft), (created) => void setSecret(created.secret))}
          />
          <Notice notice={notice} />
        </>
      )}
    </Modal>
  );
}
