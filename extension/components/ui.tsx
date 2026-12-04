import type { ComponentProps } from "react";

type Variant = "primary" | "outline" | "ghost";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand-gradient text-background shadow-[0_8px_30px_-10px_var(--color-brand-strong)] hover:brightness-110",
  outline: "border border-border-strong bg-surface/60 text-foreground hover:bg-surface-raised hover:border-subtle",
  ghost: "text-muted hover:bg-surface-raised hover:text-foreground",
};

/**
 * SOURCE OF TRUTH KEYWORDS: Button, LogoMark, Card, extension UI primitives, panel styles
 * WHAT:  The panel's button, card and logo, styled with the same brand tokens as the web app's components.
 * WHY:   The extension can't import the Next components, so it mirrors their look with the shared brand.css.
 * WHERE: extension/components/*.
 */
export function Button({ variant = "primary", className = "", type = "button", ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return (
    <button
      type={type}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-all duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}

export function Card({ className = "", ...props }: ComponentProps<"section">) {
  return <section className={`rounded-2xl border border-border bg-surface p-4 ${className}`} {...props} />;
}

export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <span aria-hidden className={`inline-flex shrink-0 items-center justify-center rounded-[9px] bg-brand-gradient ${className}`}>
      <svg viewBox="0 0 24 24" className="size-[60%] text-background" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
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
