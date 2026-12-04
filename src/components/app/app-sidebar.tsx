"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/cn";
import { SidebarAccount } from "./sidebar-account";
import { isNavActive, navGroups, type NavItem } from "./nav-items";

export type ShellUser = { name: string; email: string; image: string | null; plan: string };
export type ShellUsage = { used: number; limit: number };

/**
 * SOURCE OF TRUTH KEYWORDS: AppSidebar, sidebar, side navigation, usage meter, account card
 * WHAT:  The app's left sidebar: logo, grouped navigation with the active item as a solid pill,
 *        today's usage meter, theme switch and the account card.
 * WHY:   InsightX-style navigation that scales to every section; the same body renders in the
 *        desktop rail and the mobile drawer.
 * WHERE: src/components/app/app-shell.tsx, mobile-drawer.tsx.
 */
export function AppSidebar({ user, usage, showAdmin, onNavigate }: { user: ShellUser; usage: ShellUsage; showAdmin: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col p-4">
      <div className="px-1 pt-1">
        <Logo href="/app" />
      </div>
      <nav aria-label="App sections" className="mt-7 flex-1 space-y-6 overflow-y-auto">
        {navGroups(showAdmin).map((group) => (
          <div key={group.label}>
            <p className="px-2 text-xs font-medium text-subtle">{group.label}</p>
            <ul className="mt-2 space-y-0.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <SidebarLink item={item} active={isNavActive(pathname, item)} onNavigate={onNavigate} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <UsageMeter usage={usage} />
      <div className="mt-3 flex items-center justify-between px-1">
        <span className="text-xs text-subtle">Theme</span>
        <ThemeToggle />
      </div>
      <SidebarAccount user={user} />
    </div>
  );
}

function SidebarLink({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate?: () => void }) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm transition-colors",
        active ? "bg-foreground font-medium text-background shadow-sm" : "text-muted hover:bg-surface-raised hover:text-foreground",
      )}
    >
      <span
        className={cn(
          "inline-flex size-7 items-center justify-center rounded-lg",
          active ? "bg-brand-gradient text-on-brand" : "text-subtle",
        )}
      >
        <item.icon className="size-4" aria-hidden />
      </span>
      {item.label}
    </Link>
  );
}

function UsageMeter({ usage }: { usage: ShellUsage }) {
  const percent = Math.min(100, Math.round((usage.used / Math.max(1, usage.limit)) * 100));
  return (
    <div className="mt-4 rounded-2xl border border-border bg-surface-raised p-3">
      <div className="flex justify-between text-xs">
        <span className="text-muted">Today&apos;s summaries</span>
        <span className="font-medium tabular-nums">
          {usage.used} / {usage.limit}
        </span>
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-surface-overlay" role="progressbar" aria-valuemin={0} aria-valuemax={usage.limit} aria-valuenow={usage.used} aria-label="Summaries used today">
        <div className="h-1.5 rounded-full bg-brand-gradient transition-[width] duration-500" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
