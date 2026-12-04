"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { cn } from "@/lib/cn";

/**
 * SOURCE OF TRUTH KEYWORDS: RefreshButton, reload dashboard, router.refresh, refetch server data, live metrics
 * WHAT:  A square icon button, sized to sit next to the range control, that re-renders the current server page with fresh data.
 * WHY:   The dashboard is never cached; refreshing in place keeps the range and scroll position, unlike a
 *        full reload. The icon spins and a live region announces the refresh while it runs.
 * WHERE: src/app/admin/page.tsx.
 */
export function RefreshButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <>
      <button
        type="button"
        aria-label="Refresh data"
        title="Refresh data"
        disabled={pending}
        onClick={() => startTransition(() => router.refresh())}
        className="inline-flex size-[42px] shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-muted transition-colors hover:border-border-strong hover:text-foreground disabled:opacity-70"
      >
        <RefreshCw className={cn("size-4", pending && "animate-spin")} aria-hidden />
      </button>
      <span aria-live="polite" className="sr-only">
        {pending ? "Refreshing dashboard" : ""}
      </span>
    </>
  );
}
