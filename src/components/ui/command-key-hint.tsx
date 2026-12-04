"use client";

import { useSyncExternalStore } from "react";
import { Kbd } from "./kbd";

const noSubscription = () => () => {};

function isApplePlatform(): boolean {
  return /Mac|iPhone|iPad/.test(navigator.userAgent);
}

/**
 * SOURCE OF TRUTH KEYWORDS: CommandKeyHint, cmd k hint, ctrl k, platform shortcut, keyboard hint
 * WHAT:  The command-palette shortcut as a keycap: ⌘K on Apple devices, Ctrl K elsewhere.
 * WHERE: src/components/app/command-palette.tsx, src/components/app/summarize-form.tsx.
 */
export function CommandKeyHint({ className }: { className?: string }) {
  const apple = useSyncExternalStore(noSubscription, isApplePlatform, () => true);
  return <Kbd className={className}>{apple ? "⌘K" : "Ctrl K"}</Kbd>;
}
