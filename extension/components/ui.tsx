import type { ComponentProps, ReactNode } from "react";

type ButtonVariant = "primary" | "outline" | "ghost";
type CardTone = "plain" | "glow";
type BadgeTone = "neutral" | "brand" | "success" | "danger";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-brand-gradient text-on-brand shadow-ember hover:brightness-110",
  outline: "border border-border-strong bg-surface text-foreground hover:bg-surface-raised hover:border-subtle",
  ghost: "text-muted hover:bg-surface-raised hover:text-foreground",
};

const CARD_TONES: Record<CardTone, string> = {
  plain: "card-surface",
  glow: "glow-card",
};

const BADGE_TONES: Record<BadgeTone, string> = {
  neutral: "border border-border text-muted",
  brand: "bg-brand/12 text-brand",
  success: "bg-success/12 text-success",
  danger: "bg-danger/12 text-danger",
};

/**
 * SOURCE OF TRUTH KEYWORDS: Button, Card, Badge, Kbd, MonoLabel, IconChip, LogoMark, extension UI primitives
 * WHAT:  The panel's buttons, cards, badges, keycaps, labels and logo, in the Ember look of the web app.
 * WHY:   The extension can't import the Next components, so it mirrors src/components/ui/* with the shared
 *        brand.css tokens; only tokens, so both themes work.
 * WHERE: extension/components/*.
 */
export function Button({ variant = "primary", className = "", type = "button", ...props }: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return (
    <button
      type={type}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all duration-200 ease-out-soft active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${BUTTON_VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}

export function Card({ tone = "plain", className = "", ...props }: ComponentProps<"section"> & { tone?: CardTone }) {
  return <section className={`rounded-3xl p-4 ${CARD_TONES[tone]} ${className}`} {...props} />;
}

export function Badge({ tone = "neutral", className = "", ...props }: ComponentProps<"span"> & { tone?: BadgeTone }) {
  return <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${BADGE_TONES[tone]} ${className}`} {...props} />;
}

export function Kbd({ className = "", ...props }: ComponentProps<"kbd">) {
  return <kbd className={`rounded-md border border-border-strong bg-surface-raised px-1.5 py-0.5 font-mono text-[11px] text-muted ${className}`} {...props} />;
}

export function MonoLabel({ className = "text-muted", ...props }: ComponentProps<"p">) {
  return <p className={`font-mono text-[11px] tracking-wider uppercase ${className}`} {...props} />;
}

export function IconChip({ children, className = "border border-border bg-surface-raised text-brand" }: { children: ReactNode; className?: string }) {
  return <span className={`inline-flex size-9 shrink-0 items-center justify-center rounded-xl ${className}`}>{children}</span>;
}

export function LogoMark({ className = "size-7 rounded-[9px]" }: { className?: string }) {
  return (
    <span aria-hidden className={`inline-flex shrink-0 items-center justify-center bg-brand-gradient shadow-ember ${className}`}>
      <svg viewBox="0 0 24 24" className="size-[60%] text-on-brand" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
        <path d="M5 7h14M5 12h9M5 17h5" />
      </svg>
    </span>
  );
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
