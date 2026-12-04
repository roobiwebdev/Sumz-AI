"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";

const dateTimeFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const dateFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" });

/**
 * SOURCE OF TRUTH KEYWORDS: Panel, developer settings card, section card, panel header
 * WHAT:  The rounded card every developer-settings section sits in, with a title, blurb and an action slot.
 * WHERE: src/components/developers/*.
 */
export function Panel({ id, title, description, action, children }: { id?: string; title: string; description: React.ReactNode; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className="scroll-mt-24 rounded-3xl border border-border bg-surface/80 p-5 backdrop-blur sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-xl">
          <h2 id={id ? `${id}-title` : undefined} className="font-display text-xl font-bold tracking-tight">
            {title}
          </h2>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
        {action}
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: CopyField, secret display, copy to clipboard, monospace value, API key reveal
 * WHAT:  A monospace, selectable value with a copy button that confirms with a check mark.
 * WHERE: New API key reveal, webhook signing secrets.
 */
export function CopyField({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-xl border border-border-strong bg-background/80 py-1.5 pr-1.5 pl-3">
      <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-foreground select-all" aria-label={label}>
        {value}
      </code>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "Copied" : `Copy ${label}`}
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border text-subtle transition-colors hover:border-border-strong hover:text-foreground"
      >
        {copied ? <Check className="size-4 text-success" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      </button>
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

type Tone = "success" | "danger" | "warning" | "neutral";

const toneStyles: Record<Tone, string> = {
  success: "border-success/30 bg-success/10 text-success",
  danger: "border-danger/30 bg-danger/10 text-danger",
  warning: "border-brand/30 bg-brand/10 text-brand",
  neutral: "border-border-strong bg-surface-raised text-muted",
};

/**
 * SOURCE OF TRUTH KEYWORDS: Chip, status chip, badge, delivery status, endpoint status
 * WHAT:  A small rounded status label in one of four tones.
 * WHERE: Endpoint cards, delivery log, API key list.
 */
export function Chip({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap", toneStyles[tone], className)}>{children}</span>;
}

/**
 * SOURCE OF TRUTH KEYWORDS: Notice, inline alert, aria-live, action result message
 * WHAT:  A polite live region that announces the result of the last action.
 * WHERE: src/components/developers/*.
 */
export function Notice({ notice }: { notice: { tone: "error" | "success"; text: string } | null }) {
  return (
    <p aria-live="polite" className={cn("text-sm", notice ? "mt-3" : "sr-only", notice?.tone === "error" ? "text-danger" : "text-success")}>
      {notice?.text ?? ""}
    </p>
  );
}
