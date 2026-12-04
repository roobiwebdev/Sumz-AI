"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

/**
 * SOURCE OF TRUTH KEYWORDS: AuthCard, auth layout card, sign in card, FormAlert, OrDivider, GoogleButton
 * WHAT:  Shared building blocks for every auth screen: a frosted card over the horizon glow, alerts, divider.
 * WHERE: src/components/auth/*-form.tsx, src/app/(auth)/*.
 */
export function AuthCard({ title, description, children, footer }: { title: string; description?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-[420px]"
    >
      <div className="glass relative overflow-hidden rounded-3xl p-7 sm:p-9">
        <div aria-hidden className="pointer-events-none absolute -top-24 -left-24 size-64 rounded-full bg-brand/20 blur-3xl" />
        <div className="relative">
          <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
          {description ? <p className="mt-2 text-sm text-muted">{description}</p> : null}
          <div className="mt-7">{children}</div>
        </div>
      </div>
      {footer ? <p className="mt-6 text-center text-sm text-muted">{footer}</p> : null}
    </motion.div>
  );
}

export function FormAlert({ tone = "error", children }: { tone?: "error" | "success"; children: ReactNode }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={
        tone === "error"
          ? "rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
          : "rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-success"
      }
    >
      {children}
    </div>
  );
}

export function OrDivider() {
  return (
    <div className="my-6 flex items-center gap-3 font-mono text-[11px] tracking-wider text-muted uppercase">
      <span className="h-px flex-1 bg-border" />
      or
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}
