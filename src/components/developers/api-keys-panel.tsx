"use client";

import { KeyRound, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { revokeApiKeyAction } from "@/app/app/developers/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import type { ApiKeyView } from "@/server/developers";
import { CreateKeyDialog } from "./create-key-dialog";
import { ConfirmDialog } from "./dialog";
import { Notice, When, WhenDay } from "./primitives";
import { useAction } from "./use-action";

const UNTITLED = "Untitled key";
const CELL_LABEL = "max-md:before:mr-2 max-md:before:font-mono max-md:before:text-[11px] max-md:before:tracking-wider max-md:before:text-subtle max-md:before:uppercase max-md:before:content-[attr(data-label)]";

/**
 * SOURCE OF TRUTH KEYWORDS: ApiKeysPanel, API keys UI, keys table, create key, revoke key, last used, key prefix
 * WHAT:  The API keys card: a "Create key" dialog (full key shown once), and a table of keys with name, prefix,
 *        last used, created and a revoke action behind a confirmation. Rows stack into cards on phones.
 * WHY:   Keys are hashed at rest, so the only chance to copy one is right after creation; the UI says so.
 * WHERE: /app/developers.
 */
export function ApiKeysPanel({ keys }: { keys: ApiKeyView[] }) {
  const [creating, setCreating] = useState(false);
  return (
    <section id="api-keys" aria-labelledby="api-keys-title" className="scroll-mt-24 rounded-3xl card-surface">
      <div className="flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6">
        <div className="min-w-0 max-w-2xl">
          <h2 id="api-keys-title" className="font-display text-lg font-bold tracking-tight sm:text-xl">
            API keys
          </h2>
          <p className="mt-1 text-sm text-muted">
            Send a key as <code className="font-mono text-[0.85em] text-foreground">Authorization: Bearer &lt;key&gt;</code>. See the{" "}
            <Link href="/docs/api#authentication" className="text-brand underline-offset-4 hover:underline">
              authentication docs
            </Link>
            .
          </p>
        </div>
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus className="size-4" aria-hidden /> Create key
        </Button>
      </div>
      {keys.length === 0 ? <EmptyKeys /> : <KeyTable keys={keys} />}
      <CreateKeyDialog open={creating} onClose={() => setCreating(false)} />
    </section>
  );
}

function EmptyKeys() {
  return (
    <div className="mx-5 mb-5 flex flex-col items-center rounded-2xl border border-dashed border-border-strong px-6 py-10 text-center sm:mx-6 sm:mb-6">
      <span className="inline-flex size-11 items-center justify-center rounded-2xl border border-border bg-surface-raised text-brand">
        <KeyRound className="size-5" aria-hidden />
      </span>
      <p className="mt-3 font-medium">No API keys yet</p>
      <p className="mt-1 max-w-sm text-sm text-muted">Create a key to call the API from your server, scripts or automations.</p>
    </div>
  );
}

function KeyTable({ keys }: { keys: ApiKeyView[] }) {
  return (
    <table className="w-full text-left text-sm max-md:block">
      <caption className="sr-only">Your API keys</caption>
      <thead className="border-y border-border font-mono text-[11px] tracking-wider text-subtle uppercase max-md:sr-only">
        <tr>
          <th scope="col" className="py-2.5 pr-4 pl-6 font-medium">Name</th>
          <th scope="col" className="px-4 py-2.5 font-medium">Key</th>
          <th scope="col" className="px-4 py-2.5 font-medium">Last used</th>
          <th scope="col" className="px-4 py-2.5 font-medium">Created</th>
          <th scope="col" className="py-2.5 pr-6 pl-4 text-right font-medium">
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border max-md:block max-md:border-t max-md:border-border">
        {keys.map((key) => (
          <KeyRow key={key.id} apiKey={key} />
        ))}
      </tbody>
    </table>
  );
}

function KeyRow({ apiKey }: { apiKey: ApiKeyView }) {
  const [confirming, setConfirming] = useState(false);
  const { pending, notice, run } = useAction();
  const name = apiKey.name ?? UNTITLED;
  const expired = apiKey.expiresAt !== null && apiKey.expiresAt < new Date();

  return (
    <tr className="align-middle transition-colors hover:bg-foreground/[0.02] max-md:relative max-md:grid max-md:gap-1.5 max-md:px-5 max-md:py-4">
      <th scope="row" className="py-3.5 pr-4 pl-6 font-medium max-md:p-0 max-md:pr-12">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate">{name}</span>
          {expired ? <Badge tone="danger">Expired</Badge> : null}
        </span>
      </th>
      <td data-label="Key" className={`px-4 py-3.5 max-md:p-0 ${CELL_LABEL}`}>
        <code className="rounded-md border border-border bg-surface-raised px-1.5 py-0.5 font-mono text-xs text-foreground">{apiKey.start ? `${apiKey.start}…` : "sumz_live_…"}</code>
      </td>
      <td data-label="Last used" className={`px-4 py-3.5 text-muted max-md:p-0 max-md:text-xs ${CELL_LABEL}`}>
        {apiKey.lastUsedAt ? <When date={apiKey.lastUsedAt} /> : <span className="text-subtle">Never</span>}
      </td>
      <td data-label="Created" className={`px-4 py-3.5 text-muted max-md:p-0 max-md:text-xs ${CELL_LABEL}`}>
        <WhenDay date={apiKey.createdAt} />
      </td>
      <td className="py-3.5 pr-6 pl-4 text-right max-md:absolute max-md:top-3 max-md:right-4 max-md:p-0">
        <IconButton label={`Revoke ${name}`} tone="danger" onClick={() => setConfirming(true)} disabled={pending}>
          <Trash2 className="size-4" aria-hidden />
        </IconButton>
        <ConfirmDialog
          open={confirming}
          onClose={() => setConfirming(false)}
          title={`Revoke “${name}”?`}
          description="Requests that use this key will fail with 401 right away. This can’t be undone."
          confirmLabel="Revoke key"
          pending={pending}
          onConfirm={() => run(() => revokeApiKeyAction(apiKey.id), () => void setConfirming(false))}
        >
          <Notice notice={notice} className="mt-0 mb-4" />
        </ConfirmDialog>
      </td>
    </tr>
  );
}
