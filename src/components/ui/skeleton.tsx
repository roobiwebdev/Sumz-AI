import { cn } from "@/lib/cn";

/**
 * SOURCE OF TRUTH KEYWORDS: Skeleton, loading placeholder, shimmer
 * WHAT:  A pulsing block that holds a layout's shape while data loads.
 * WHERE: loading.tsx files and async panels.
 */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-xl bg-surface-raised", className)} />;
}
