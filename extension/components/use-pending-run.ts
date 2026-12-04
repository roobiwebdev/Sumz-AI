import { useEffect, useRef } from "react";
import { PENDING_RUN_MAX_AGE_MS, pendingRunItem, type PendingRun } from "../lib/storage";

/**
 * SOURCE OF TRUTH KEYWORDS: usePendingRun, context menu, keyboard shortcut, Alt+Shift+S, pending summarize
 * WHAT:  Picks up a "summarize this tab" request left by the background (context menu or shortcut), whether
 *        the panel was already open or is opening because of it, and runs it once.
 * WHERE: extension/components/panel.tsx.
 */
export function usePendingRun(onRun: (tabId: number) => void): void {
  const handler = useRef(onRun);
  useEffect(() => {
    handler.current = onRun;
  }, [onRun]);

  useEffect(() => {
    const take = (run: PendingRun | null) => {
      if (!run || Date.now() - run.requestedAt > PENDING_RUN_MAX_AGE_MS) return;
      void pendingRunItem.removeValue();
      handler.current(run.tabId);
    };
    void pendingRunItem.getValue().then(take);
    return pendingRunItem.watch(take);
  }, []);
}
