"use client";

import { ShieldAlert } from "lucide-react";
import { useState } from "react";
import { createApiKeyAction } from "@/app/app/developers/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Modal } from "./dialog";
import { CopyField, Notice } from "./primitives";
import { useAction } from "./use-action";

const KEY_NAME_MAX = 64;

/**
 * SOURCE OF TRUTH KEYWORDS: CreateKeyDialog, create API key, name key, show key once, copy new key
 * WHAT:  A two-step dialog: name the key, then show the full key once with a copy button and a warning.
 * WHY:   The key can't be shown again, so it gets its own focused step instead of a banner that scrolls away.
 * WHERE: ApiKeysPanel.
 */
export function CreateKeyDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [created, setCreated] = useState<{ key: string; name: string } | null>(null);

  function close() {
    setCreated(null);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title={created ? "Save your API key" : "Create an API key"}
      description={created ? undefined : "Name it after where it will run, so you know what breaks if you revoke it."}
    >
      {created ? <CreatedKey created={created} onDone={close} /> : <NameForm onCreated={setCreated} onCancel={close} />}
    </Modal>
  );
}

function NameForm({ onCreated, onCancel }: { onCreated: (created: { key: string; name: string }) => void; onCancel: () => void }) {
  const [name, setName] = useState("");
  const { pending, notice, run } = useAction();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const keyName = name.trim();
    run(
      () => createApiKeyAction(keyName),
      ({ key }) => onCreated({ key, name: keyName }),
    );
  }

  return (
    <form onSubmit={submit}>
      <Field id="api-key-name" label="Key name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Production server" maxLength={KEY_NAME_MAX} required autoFocus />
      <Notice notice={notice} />
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={pending || !name.trim()}>
          {pending ? <Spinner className="size-4 border-on-brand border-r-transparent" /> : null}
          Create key
        </Button>
      </div>
    </form>
  );
}

function CreatedKey({ created, onDone }: { created: { key: string; name: string }; onDone: () => void }) {
  return (
    <div role="status">
      <p className="flex items-start gap-2.5 rounded-2xl border border-brand/30 bg-brand/[0.07] px-3.5 py-3 text-sm text-foreground">
        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
        <span>
          Copy <strong className="font-semibold">“{created.name}”</strong> now. It is stored hashed, so you won’t be able to see it again.
        </span>
      </p>
      <div className="mt-4">
        <CopyField value={created.key} label="new API key" />
      </div>
      <div className="mt-6 flex justify-end">
        <Button size="sm" variant="secondary" onClick={onDone}>
          I’ve saved it
        </Button>
      </div>
    </div>
  );
}
