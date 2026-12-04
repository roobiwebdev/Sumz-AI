"use client";

import { useEffect, useState } from "react";
import type { z } from "zod";

const DEFAULT_INTERVAL_MS = 2000;

type PollOptions<Schema extends z.ZodType> = {
  url: string;
  schema: Schema;
  initial: z.infer<Schema>;
  isActive: (data: z.infer<Schema>) => boolean;
  intervalMs?: number;
};

/**
 * SOURCE OF TRUTH KEYWORDS: usePolled, polling hook, live progress, document.hidden, visibilitychange, stop when done
 * WHAT:  Keeps server data fresh by fetching `url` every 2 s while `isActive(data)` is true. Polling pauses
 *        while the tab is hidden, fetches at once when it becomes visible, and stops when the work is done.
 *        Each response is parsed with `schema`; a bad or failed response keeps the last good data.
 * WHY:   Imports run in background jobs, so the page polls a cheap GET instead of holding a socket open,
 *        and never polls a tab nobody is looking at. The next request starts only after the last one ends.
 * WHERE: src/components/app/import/import-detail.tsx, import-history.tsx.
 */
export function usePolled<Schema extends z.ZodType>({ url, schema, initial, isActive, intervalMs = DEFAULT_INTERVAL_MS }: PollOptions<Schema>) {
  const [data, setData] = useState<z.infer<Schema>>(initial);
  const active = isActive(data);

  useEffect(() => {
    if (!active) return;
    let timer: number | undefined;
    const controller = new AbortController();

    async function tick() {
      timer = undefined;
      if (document.hidden) return;
      try {
        const response = await fetch(url, { cache: "no-store", signal: controller.signal });
        const parsed = schema.safeParse(response.ok ? await response.json() : null);
        if (parsed.success) setData(parsed.data);
      } catch {
        if (controller.signal.aborted) return;
      }
      if (!controller.signal.aborted) timer = window.setTimeout(tick, intervalMs);
    }

    function onVisibilityChange() {
      if (!document.hidden && timer === undefined) void tick();
    }

    timer = window.setTimeout(tick, intervalMs);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [url, schema, active, intervalMs]);

  return [data, setData] as const;
}
