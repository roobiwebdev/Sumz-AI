"use client";

import type { Route } from "next";
import { BookOpen, Code2, Download, MessageSquareText, Shield, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

type NavItem = { href: Route; label: string; icon: LucideIcon; exact?: boolean };

const NAV_ITEMS: NavItem[] = [
  { href: "/app", label: "Library", icon: BookOpen, exact: true },
  { href: "/app/chat", label: "Chat", icon: MessageSquareText },
  { href: "/app/import", label: "Import", icon: Download },
  { href: "/app/developers", label: "Developers", icon: Code2 },
];

const ADMIN_ITEM: NavItem = { href: "/admin", label: "Admin", icon: Shield };

function isActive(pathname: string, item: NavItem): boolean {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/**
 * SOURCE OF TRUTH KEYWORDS: AppNav, app navigation, tabs, Library, Chat, Import, Developers, Admin link
 * WHAT:  The signed-in section tabs with an animated active pill; the Admin tab shows only for admins.
 * WHY:   One list of app sections so every feature page is reachable the same way on desktop and phone.
 * WHERE: src/components/app/app-shell.tsx.
 */
export function AppNav({ showAdmin }: { showAdmin: boolean }) {
  const pathname = usePathname();
  const items = showAdmin ? [...NAV_ITEMS, ADMIN_ITEM] : NAV_ITEMS;
  return (
    <nav aria-label="App sections" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
      <ul className="flex w-max items-center gap-1 rounded-full border border-border bg-surface/70 p-1 backdrop-blur">
        {items.map((item) => {
          const active = isActive(pathname, item);
          return (
            <li key={item.href} className="relative">
              {active ? (
                <motion.span
                  layoutId="app-nav-pill"
                  className="absolute inset-0 rounded-full bg-surface-raised ring-1 ring-border-strong"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              ) : null}
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                  active ? "text-foreground" : "text-muted hover:text-foreground",
                )}
              >
                <item.icon className={cn("size-4", active && "text-brand")} aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
