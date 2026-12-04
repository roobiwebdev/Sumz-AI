"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/cn";

/**
 * SOURCE OF TRUTH KEYWORDS: Modal, dialog, native dialog, focus trap, escape to close, developer dialog
 * WHAT:  A modal on the native <dialog> (focus trap, Escape and backdrop click close it) with a title, an
 *        optional blurb and a close button. Content mounts only while open, so forms reset on reopen.
 * WHY:   Creating keys, editing endpoints and confirming destructive actions all need the same frame.
 * WHERE: src/components/developers/*.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  size = "md",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: React.ReactNode;
  size?: "md" | "lg";
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      aria-labelledby={titleId}
      className={cn(
        "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto rounded-3xl p-0 text-foreground glow-card backdrop:bg-background/75 backdrop:backdrop-blur-sm",
        size === "lg" ? "max-w-xl" : "max-w-md",
      )}
    >
      {open ? (
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 id={titleId} className="font-display text-xl font-bold tracking-tight">
                {title}
              </h2>
              {description ? <p className="mt-1.5 text-sm text-muted">{description}</p> : null}
            </div>
            <IconButton label="Close" onClick={onClose} className="-mt-1 -mr-1">
              <X className="size-4" aria-hidden />
            </IconButton>
          </div>
          <div className="mt-6">{children}</div>
        </div>
      ) : null}
    </dialog>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: ConfirmDialog, destructive confirm, revoke confirm, delete confirm, rotate confirm
 * WHAT:  A small modal that explains a destructive action and runs it only on an explicit second click.
 * WHY:   Revoking a key, rotating a secret or deleting an endpoint can break a live integration.
 * WHERE: API key table, webhook endpoint menu.
 */
export function ConfirmDialog({
  open,
  onClose,
  title,
  description,
  confirmLabel,
  pending,
  onConfirm,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  pending: boolean;
  onConfirm: () => void;
  children?: React.ReactNode;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} description={description}>
      {children}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="danger" size="sm" onClick={onConfirm} disabled={pending} autoFocus>
          {pending ? <Spinner className="size-4 border-current border-r-transparent" /> : null}
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
