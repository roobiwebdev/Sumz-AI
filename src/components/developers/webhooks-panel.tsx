"use client";

import { Plus, ShieldCheck, Webhook } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { createEndpointAction } from "@/app/app/developers/actions";
import { Button } from "@/components/ui/button";
import type { EndpointView } from "@/server/webhooks/endpoints";
import { EndpointCard } from "./endpoint-card";
import { EndpointForm } from "./endpoint-form";
import { CopyField, Notice, Panel } from "./primitives";
import { useAction } from "./use-action";

/**
 * SOURCE OF TRUTH KEYWORDS: WebhooksPanel, webhook endpoints UI, add endpoint, signing secret shown, endpoint list
 * WHAT:  Lists the user's webhook endpoints and adds new ones, showing the signing secret right after creation.
 * WHERE: /app/developers.
 */
export function WebhooksPanel({ endpoints, maxEndpoints }: { endpoints: EndpointView[]; maxEndpoints: number }) {
  const [adding, setAdding] = useState(false);
  const [newSecret, setNewSecret] = useState<string | null>(null);
  const { pending, notice, run } = useAction();
  const full = endpoints.length >= maxEndpoints;

  return (
    <Panel
      id="webhooks"
      title="Webhooks"
      description={
        <>
          Get a signed HTTPS POST when something happens in your account.{" "}
          <Link href="/docs/api#webhooks" className="text-brand underline-offset-4 hover:underline">
            Verify signatures
          </Link>{" "}
          before trusting a payload.
        </>
      }
      action={
        adding ? null : (
          <Button size="sm" onClick={() => setAdding(true)} disabled={full}>
            <Plus className="size-4" aria-hidden /> Add endpoint
          </Button>
        )
      }
    >
      <AnimatePresence initial={false}>
        {adding ? (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mb-5 rounded-2xl border border-border-strong bg-background/40 p-4">
              <EndpointForm
                idPrefix="new-endpoint"
                initial={{ url: "", description: "", events: ["summary.created"] }}
                submitLabel="Add endpoint"
                pending={pending}
                onCancel={() => setAdding(false)}
                onSubmit={(draft) =>
                  run(
                    () => createEndpointAction(draft),
                    ({ secret }) => {
                      setAdding(false);
                      setNewSecret(secret);
                      return "Endpoint added.";
                    },
                  )
                }
              />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
      <Notice notice={notice} />

      {newSecret ? (
        <div className="mb-5 rounded-2xl border border-brand/40 bg-brand/[0.07] p-4" role="status">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="size-4 text-brand" aria-hidden /> Signing secret for your new endpoint
          </p>
          <p className="mt-1 text-xs text-muted">Store it with your receiver. You can reveal it again from the endpoint at any time.</p>
          <div className="mt-3">
            <CopyField value={newSecret} label="signing secret" />
          </div>
          <Button variant="ghost" size="sm" className="mt-2 h-8 px-3" onClick={() => setNewSecret(null)}>
            Done
          </Button>
        </div>
      ) : null}

      {endpoints.length === 0 && !adding ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border-strong px-6 py-10 text-center">
          <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-surface-raised ring-1 ring-border">
            <Webhook className="size-5 text-brand" aria-hidden />
          </span>
          <p className="mt-3 font-medium">No endpoints yet</p>
          <p className="mt-1 max-w-sm text-sm text-muted">Add an endpoint to get summary.created and other events pushed to your server.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {endpoints.map((endpoint) => (
            <EndpointCard key={endpoint.id} endpoint={endpoint} />
          ))}
        </ul>
      )}
      {full ? <p className="mt-3 text-xs text-subtle">You’ve reached the limit of {maxEndpoints} endpoints.</p> : null}
    </Panel>
  );
}
