"use client";

import { cn } from "@/lib/cn";

/**
 * SOURCE OF TRUTH KEYWORDS: Switch, toggle, on off control, enable endpoint, role switch
 * WHAT:  An accessible on/off switch (role="switch") with an ember track when on.
 * WHERE: Webhook endpoint rows (enable/disable).
 */
export function Switch({ checked, onToggle, label, disabled }: { checked: boolean; onToggle: () => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200 disabled:opacity-50",
        checked ? "border-transparent bg-brand-gradient" : "border-border-strong bg-surface-raised",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "inline-block size-[18px] rounded-full transition-transform duration-200 ease-out-soft",
          checked ? "translate-x-[22px] bg-on-brand" : "translate-x-[2px] bg-subtle",
        )}
      />
    </button>
  );
}
