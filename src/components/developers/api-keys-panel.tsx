"use client";

import { KeyRound, Plus, ShieldAlert } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { createApiKeyAction, revokeApiKeyAction } from "@/app/app/developers/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { ApiKeyView } from "@/server/developers";
import { ConfirmButton } from "./confirm-button";
import { Chip, CopyField, Notice, Panel, When, WhenDay } from "./primitives";
import { useAction } from "./use-action";

/**
 * SOURCE OF TRUTH KEYWORDS: ApiKeysPanel, API keys UI, create key, reveal key once, revoke key, last used
 * WHAT:  Create (full key shown once with copy), list (start, last used, created) and revoke API keys.
 * WHY:   Keys are hashed at rest, so the only chance to copy one is right after creation; the UI says so.
 * WHERE: /app/developers.
 */
export function ApiKeysPanel({ keys }: { keys: ApiKeyView[] }) {
  const [name, setName] = useState("");
  const [created, setCreated] = useState<{ key: string; name: string } | null>(null);
  const { pending, notice, run } = useAction();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const keyName = name.trim();
    run(
      () => createApiKeyAction(keyName),
      ({ key }) => {
        setCreated({ key, name: keyName });
        setName("");
      },
    );
  }

  return (
    <Panel
      id="api-keys"
      title="API keys"
      description={
        <>
          Authenticate requests with <code className="font-mono text-foreground">Authorization: Bearer &lt;key&gt;</code>. Read the{" "}
          <Link href="/docs/api" className="text-brand underline-offset-4 hover:underline">
            API reference
          </Link>
          .
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="api-key-name" className="sr-only">
          Key name
        </label>
        <Input id="api-key-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Key name, e.g. Production server" maxLength={64} required />
        <Button type="submit" disabled={pending || !name.trim()} className="shrink-0">
          {pending ? <Spinner className="size-4 border-background border-r-transparent" /> : <Plus className="size-4" aria-hidden />}
          Create key
        </Button>
      </form>
      <Notice notice={notice} />

      <AnimatePresence>
        {created ? (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="mt-4 rounded-2xl border border-brand/40 bg-brand/[0.07] p-4"
            role="status"
          >
            <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <ShieldAlert className="size-4 text-brand" aria-hidden />
              Copy “{created.name}” now. You won’t be able to see it again.
            </p>
            <div className="mt-3">
              <CopyField value={created.key} label="new API key" />
            </div>
            <Button variant="ghost" size="sm" className="mt-2 h-8 px-3" onClick={() => setCreated(null)}>
              I’ve saved it
            </Button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {keys.length === 0 ? <EmptyKeys /> : <KeyList keys={keys} />}
    </Panel>
  );
}

function EmptyKeys() {
  return (
    <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-border-strong px-6 py-10 text-center">
      <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-surface-raised ring-1 ring-border">
        <KeyRound className="size-5 text-brand" aria-hidden />
      </span>
      <p className="mt-3 font-medium">No API keys yet</p>
      <p className="mt-1 max-w-sm text-sm text-muted">Create a key to call the API from your server, scripts or automations.</p>
    </div>
  );
}

function KeyList({ keys }: { keys: ApiKeyView[] }) {
  return (
    <ul className="mt-6 divide-y divide-border overflow-hidden rounded-2xl border border-border">
      {keys.map((key) => (
        <KeyRow key={key.id} apiKey={key} />
      ))}
    </ul>
  );
}

function KeyRow({ apiKey }: { apiKey: ApiKeyView }) {
  const { pending, notice, run } = useAction();
  const expired = apiKey.expiresAt !== null && apiKey.expiresAt < new Date();
  return (
    <li className="flex flex-col gap-3 bg-background/40 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate font-medium">{apiKey.name ?? "Untitled key"}</span>
          {expired ? <Chip tone="danger">Expired</Chip> : null}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-subtle">
          <code className="font-mono text-muted">{apiKey.start ? `${apiKey.start}…` : "sumz_live_…"}</code>
          <span>
            Last used {apiKey.lastUsedAt ? <When date={apiKey.lastUsedAt} /> : "never"}
          </span>
          <span>
            Created <WhenDay date={apiKey.createdAt} />
          </span>
        </div>
        <Notice notice={notice} />
      </div>
      <ConfirmButton
        label={pending ? "Revoking…" : "Revoke"}
        confirmLabel="Revoke"
        prompt="Requests using it will fail."
        disabled={pending}
        onConfirm={() => run(() => revokeApiKeyAction(apiKey.id))}
      />
    </li>
  );
}
