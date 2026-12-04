import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * SOURCE OF TRUTH KEYWORDS: Panel, dashboard card, admin card, section card, PanelEmpty, empty state
 * WHAT:  The card every admin dashboard block sits in: title, optional description and action, body.
 *        PanelEmpty is the shared "nothing in this range" message.
 * WHY:   One card style keeps the dashboard calm and aligned; min-w-0 stops wide tables from widening the
 *        page on phones.
 * WHERE: src/app/admin/*, src/components/admin/*.
 */
export function Panel({
  title,
  description,
  action,
  className,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("relative min-w-0 rounded-2xl border border-border bg-surface/80 p-5 backdrop-blur sm:p-6", className)}>
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-base font-semibold tracking-tight">{title}</h2>
          {description ? <p className="mt-0.5 text-xs text-subtle">{description}</p> : null}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function PanelEmpty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-subtle">{children}</p>;
}
