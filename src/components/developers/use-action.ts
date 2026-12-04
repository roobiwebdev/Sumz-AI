"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/app/app/developers/actions";

export type ActionNotice = { tone: "error" | "success"; text: string };

/**
 * SOURCE OF TRUTH KEYWORDS: useAction, server action runner, pending state, action notice, transition
 * WHAT:  Runs a developer-settings server action in a transition and keeps a success/error notice for an
 *        aria-live region.
 * WHY:   Every button on the page has the same pending → result flow; this keeps the components declarative.
 * WHERE: src/components/developers/*.
 */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<ActionNotice | null>(null);

  function run<T>(action: () => Promise<ActionResult<T>>, onSuccess?: (value: T) => string | void) {
    setNotice(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) {
          setNotice({ tone: "error", text: result.error });
          return;
        }
        const text = onSuccess?.(result.value);
        if (text) setNotice({ tone: "success", text });
      } catch {
        setNotice({ tone: "error", text: "Something went wrong. Try again." });
      }
    });
  }

  return { pending, notice, run, clearNotice: () => setNotice(null) };
}
