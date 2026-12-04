"use client";

import type { LucideIcon } from "lucide-react";
import { MoreHorizontal } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";

export type MenuAction = { label: string; icon: LucideIcon; onSelect: () => void; danger?: boolean; disabled?: boolean };

/**
 * SOURCE OF TRUTH KEYWORDS: ActionMenu, kebab menu, overflow menu, row actions, menu button, dropdown menu
 * WHAT:  A "more" icon button that opens a menu of actions. Arrow keys, Home/End move, Escape and outside
 *        clicks close it and focus returns to the button.
 * WHY:   Endpoint rows have six actions; a menu keeps the row calm on phones without hiding anything.
 * WHERE: Webhook endpoint rows.
 */
export function ActionMenu({ label, actions }: { label: string; actions: MenuAction[] }) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!open) return;
    items.current.find((item) => item && !item.disabled)?.focus();
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  function onMenuKey(event: KeyboardEvent<HTMLDivElement>) {
    const enabled = items.current.filter((item): item is HTMLButtonElement => item !== null && !item.disabled);
    const index = enabled.findIndex((item) => item === document.activeElement);
    const targets: Record<string, number> = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: enabled.length - 1 };
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }
    const target = targets[event.key];
    if (target === undefined) return;
    event.preventDefault();
    enabled[(target + enabled.length) % enabled.length]?.focus();
  }

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "inline-flex size-9 items-center justify-center rounded-xl border text-subtle transition-colors hover:border-border-strong hover:text-foreground",
          open ? "border-border-strong bg-surface-raised text-foreground" : "border-border",
        )}
      >
        <MoreHorizontal className="size-4" aria-hidden />
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label={label}
          onKeyDown={onMenuKey}
          className="absolute top-full right-0 z-30 mt-2 w-52 rounded-2xl border border-border-strong bg-surface-overlay p-1.5"
        >
          {actions.map((action, index) => (
            <button
              key={action.label}
              ref={(node) => {
                items.current[index] = node;
              }}
              type="button"
              role="menuitem"
              disabled={action.disabled}
              onClick={() => {
                close();
                action.onSelect();
              }}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition-colors focus:outline-none disabled:pointer-events-none disabled:opacity-40",
                action.danger ? "text-danger hover:bg-danger/10 focus-visible:bg-danger/10" : "text-foreground hover:bg-foreground/[0.06] focus-visible:bg-foreground/[0.06]",
              )}
            >
              <action.icon className={cn("size-4 shrink-0", action.danger ? "" : "text-subtle")} aria-hidden />
              {action.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
