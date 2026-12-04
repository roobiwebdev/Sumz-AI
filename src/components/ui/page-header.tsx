import { cn } from "@/lib/cn";

/**
 * SOURCE OF TRUTH KEYWORDS: PageHeader, page title, section heading, page actions
 * WHAT:  The title row at the top of every app page: title, optional description and actions.
 * WHY:   Pages line up under the shell's top bar with the same type scale and spacing.
 * WHERE: Every page under src/app/app and src/app/admin.
 */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        {description ? <p className="mt-1.5 max-w-2xl text-sm text-muted sm:text-base">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
