"use client";

import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/cn";

const LINKS = [
  { href: "/#product", label: "Product" },
  { href: "/#chat", label: "Chat" },
  { href: "/extension", label: "Extension" },
  { href: "/docs/api", label: "API" },
  { href: "/#pricing", label: "Pricing" },
] as const;

/**
 * SOURCE OF TRUTH KEYWORDS: Nav, landing nav, glass pill nav, marketing header, mobile menu, Open app
 * WHAT:  The floating glass pill navigation for the landing, /extension and /privacy, with a phone menu.
 * WHY:   One header for every marketing page; signed-in visitors get "Open app" instead of the auth links.
 * WHERE: src/app/page.tsx, src/app/extension/page.tsx, src/app/privacy/page.tsx.
 */
export function Nav({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4">
      <nav
        aria-label="Main"
        className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 rounded-2xl border border-foreground/10 bg-background/75 pr-2 pl-4 shadow-[inset_0_1px_0_color-mix(in_oklab,var(--color-foreground)_8%,transparent)] backdrop-blur-xl backdrop-saturate-150"
      >
        <Logo />
        <div className="hidden items-center gap-1 lg:flex">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="rounded-lg px-3.5 py-2 text-sm text-muted transition-colors hover:text-foreground">
              {link.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
          <AccountLinks signedIn={signedIn} className="hidden md:flex" />
          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-xl text-muted hover:bg-surface-raised hover:text-foreground lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </nav>
      <AnimatePresence>
        {open ? (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="mx-auto mt-2 max-w-5xl rounded-2xl border border-foreground/10 bg-background/90 p-2 backdrop-blur-xl lg:hidden"
          >
            {LINKS.map((link) => (
              <Link key={link.href} href={link.href} onClick={close} className="block rounded-xl px-4 py-3 text-muted hover:bg-surface-raised hover:text-foreground">
                {link.label}
              </Link>
            ))}
            <div className="mt-2 flex items-center justify-between gap-3 border-t border-border px-2 pt-3 pb-1">
              <span className="text-sm text-subtle">Theme</span>
              <ThemeToggle />
            </div>
            <AccountLinks signedIn={signedIn} className="mt-2 grid grid-cols-2 md:hidden" onNavigate={close} />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

function AccountLinks({ signedIn, className, onNavigate }: { signedIn: boolean; className?: string; onNavigate?: () => void }) {
  if (signedIn) {
    return (
      <div className={cn("gap-2", className)}>
        <ButtonLink href="/app" size="sm" className="col-span-2" onClick={onNavigate}>
          Open app
        </ButtonLink>
      </div>
    );
  }
  return (
    <div className={cn("items-center gap-2", className)}>
      <ButtonLink href="/sign-in" variant="ghost" size="sm" onClick={onNavigate}>
        Sign in
      </ButtonLink>
      <ButtonLink href="/sign-up" variant="outline" size="sm" onClick={onNavigate}>
        Get started
      </ButtonLink>
    </div>
  );
}
