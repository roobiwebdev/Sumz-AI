import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";

/**
 * SOURCE OF TRUTH KEYWORDS: Panel, dashboard card, admin card, section card, PanelEmpty, empty state
 * WHAT:  The card every admin block sits in: title, optional description and action, body.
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
    <Card className={cn("relative flex min-w-0 flex-col p-5 sm:p-6", className)}>
      <section aria-label={title} className="flex min-w-0 flex-1 flex-col">
        <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold tracking-tight">{title}</h2>
            {description ? <p className="mt-0.5 text-xs text-muted">{description}</p> : null}
          </div>
          {action}
        </header>
        {children}
      </section>
    </Card>
  );
}

export function PanelEmpty({ children }: { children: ReactNode }) {
  return (
    <p className="flex flex-1 items-center justify-center rounded-2xl border border-dashed border-border bg-foreground/[0.02] px-4 py-10 text-center text-sm text-muted">
      {children}
    </p>
  );
}
