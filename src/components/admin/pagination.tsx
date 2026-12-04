import type { Route } from "next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";

/**
 * SOURCE OF TRUTH KEYWORDS: Pagination, page links, previous next, server-side paging, ?page=
 * WHAT:  Previous / next links and a "page x of y" readout that keep the other query params.
 * WHY:   Paging is server-side through the URL, so it works without JS and is linkable.
 * WHERE: /admin/users, /admin/audit.
 */
export function Pagination({
  pathname,
  page,
  pageCount,
  query,
}: {
  pathname: Route;
  page: number;
  pageCount: number;
  query: Record<string, string>;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 text-sm">
      <PageLink pathname={pathname} query={query} page={page - 1} disabled={page <= 1} label="Previous">
        <ChevronLeft className="size-4" aria-hidden /> Previous
      </PageLink>
      <span className="text-muted tabular-nums">
        Page {page} of {pageCount}
      </span>
      <PageLink pathname={pathname} query={query} page={page + 1} disabled={page >= pageCount} label="Next">
        Next <ChevronRight className="size-4" aria-hidden />
      </PageLink>
    </nav>
  );
}

function PageLink({
  pathname,
  query,
  page,
  disabled,
  label,
  children,
}: {
  pathname: Route;
  query: Record<string, string>;
  page: number;
  disabled: boolean;
  label: string;
  children: React.ReactNode;
}) {
  const style = "inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 font-medium";
  if (disabled) {
    return (
      <span aria-disabled="true" aria-label={label} className={cn(style, "text-subtle opacity-50")}>
        {children}
      </span>
    );
  }
  return (
    <Link
      href={{ pathname, query: { ...query, page: String(page) } }}
      className={cn(style, "text-muted transition-colors hover:bg-surface-raised hover:text-foreground")}
    >
      {children}
    </Link>
  );
}
