"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

/**
 * SOURCE OF TRUTH KEYWORDS: ConfirmButton, destructive confirm, revoke confirm, delete confirm, two-step button
 * WHAT:  A button that asks "Are you sure?" inline before running a destructive action.
 * WHY:   Revoking a key or deleting an endpoint breaks integrations; an inline second step is harder to
 *        hit by accident than a single click and needs no modal.
 * WHERE: API key list, endpoint cards.
 */
export function ConfirmButton({ label, confirmLabel, prompt, onConfirm, disabled }: { label: React.ReactNode; confirmLabel: string; prompt: string; onConfirm: () => void; disabled?: boolean }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <Button variant="ghost" size="sm" className="h-8 px-3 text-danger hover:text-danger" onClick={() => setAsking(true)} disabled={disabled}>
        {label}
      </Button>
    );
  }
  return (
    <span role="group" aria-label={prompt} className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-danger/30 bg-danger/10 py-0.5 pr-0.5 pl-3 text-xs text-danger">
      {prompt}
      <Button
        size="sm"
        className="h-7 bg-danger px-3 text-background hover:bg-danger/90"
        variant="secondary"
        autoFocus
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        {confirmLabel}
      </Button>
      <Button variant="ghost" size="sm" className="h-7 px-3" onClick={() => setAsking(false)}>
        Cancel
      </Button>
    </span>
  );
}
