"use client";

import { Check, ChevronDown, Copy } from "lucide-react";
import { useId } from "react";
import { Card } from "@/components/ui/card";
import { useCopy } from "@/components/ui/copy-button";
import { cn } from "@/lib/cn";

const dateTimeFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const dateFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" });

/**
 * SOURCE OF TRUTH KEYWORDS: DevSection, developer settings card, section card, card header, panel
 * WHAT:  The rounded card every developer-settings section sits in: title, short blurb, an action slot, content.
 * WHERE: src/components/developers/*.
 */
export function DevSection({
  id,
  title,
  description,
  action,
  children,
}: {
  id: string;
  title: string;
  description: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-2xl">
            <h2 id={`${id}-title`} className="font-display text-lg font-bold tracking-tight sm:text-xl">
              {title}
            </h2>
            <p className="mt-1 text-sm text-muted">{description}</p>
          </div>
          {action ? <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div> : null}
        </div>
        <div className="mt-6">{children}</div>
      </Card>
    </section>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: CopyField, secret display, copy to clipboard, monospace value, API key reveal
 * WHAT:  A monospace, selectable value with a labelled copy button that confirms with a check mark.
 * WHERE: New API key dialog, webhook signing secrets.
 */
export function CopyField({ value, label }: { value: string; label: string }) {
  const { copied, copy } = useCopy();
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-xl border border-border-strong bg-background py-1.5 pr-1.5 pl-3">
      <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-foreground select-all" aria-label={label}>
        {value}
      </code>
      <button
        type="button"
        onClick={() => copy(value)}
        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-muted transition-colors hover:border-border-strong hover:text-foreground"
      >
        {copied ? <Check className="size-3.5 text-success" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
        {copied ? "Copied" : "Copy"}
        <span className="sr-only"> {label}</span>
      </button>
    </div>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: FilterSelect, select pill, dropdown filter, key filter, endpoint filter
 * WHAT:  A compact native select with a visually hidden label and a chevron, for filtering a card's data.
 * WHERE: Usage chart key filter, delivery log endpoint filter.
 */
export function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  const id = useId();
  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 max-w-[200px] appearance-none truncate rounded-xl border border-border bg-surface-raised pr-8 pl-3 text-sm font-medium text-foreground transition-colors hover:border-border-strong focus:border-brand/70 focus:ring-4 focus:ring-brand/10 focus:outline-none"
      >
        {options.map((option) => (
          <option key={option.value || "none"} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-subtle" aria-hidden />
    </div>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: When, WhenDay, formatted date, time element, hydration-safe date
 * WHAT:  <time> elements showing a date with time (When) or the day only (WhenDay). Hydration warnings are
 *        suppressed because the server and the browser may format in different time zones.
 * WHERE: src/components/developers/*.
 */
export function When({ date }: { date: Date }) {
  return <FormattedTime date={date} format={dateTimeFormat} />;
}

export function WhenDay({ date }: { date: Date }) {
  return <FormattedTime date={date} format={dateFormat} />;
}

function FormattedTime({ date, format }: { date: Date; format: Intl.DateTimeFormat }) {
  return (
    <time dateTime={date.toISOString()} suppressHydrationWarning>
      {format.format(date)}
    </time>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: Notice, inline alert, aria-live, action result message
 * WHAT:  A polite live region that announces the result of the last action.
 * WHERE: src/components/developers/*.
 */
export function Notice({ notice, className }: { notice: { tone: "error" | "success"; text: string } | null; className?: string }) {
  return (
    <p aria-live="polite" className={cn("text-sm", notice ? "mt-3" : "sr-only", notice?.tone === "error" ? "text-danger" : "text-success", className)}>
      {notice?.text ?? ""}
    </p>
  );
}
