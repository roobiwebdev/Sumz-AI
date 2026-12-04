import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/**
 * SOURCE OF TRUTH KEYWORDS: Kbd, keyboard shortcut, key hint, cmd k
 * WHAT:  A small keycap for shortcut hints.
 * WHERE: Command palette trigger, chat composer, extension page.
 */
export function Kbd({ className, ...props }: ComponentProps<"kbd">) {
  return <kbd className={cn("rounded-md border border-border-strong bg-surface-raised px-1.5 py-0.5 font-mono text-[11px] text-muted", className)} {...props} />;
}
