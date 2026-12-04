"use client";

import type { Route } from "next";
import { ScrollText, Shield, Users, LayoutDashboard, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

type AdminSection = { href: Route; label: string; icon: LucideIcon; exact?: boolean };

const SECTIONS: AdminSection[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/audit", label: "Audit log", icon: ScrollText },
];

function isActive(pathname: string, section: AdminSection): boolean {
  return section.exact ? pathname === section.href : pathname.startsWith(section.href);
}

/**
 * SOURCE OF TRUTH KEYWORDS: AdminNav, admin badge, admin sections, Overview Users Audit, admin sub navigation
 * WHAT:  The admin area's badge and section tabs (Overview, Users, Audit log).
 * WHY:   Makes it obvious you're in a privileged area and keeps the three admin pages one click apart.
 * WHERE: src/app/admin/layout.tsx.
 */
export function AdminNav() {
  const pathname = usePathname();
  return (
    <div className="mb-8 flex flex-wrap items-center gap-3 border-b border-border pb-4">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-gradient px-2.5 py-1 text-xs font-bold tracking-wide text-background uppercase">
        <Shield className="size-3.5" aria-hidden />
        Admin
      </span>
      <nav aria-label="Admin sections" className="-mx-1 min-w-0 overflow-x-auto px-1 [scrollbar-width:none]">
        <ul className="flex w-max items-center gap-1">
          {SECTIONS.map((section) => {
            const active = isActive(pathname, section);
            return (
              <li key={section.href}>
                <Link
                  href={section.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                    active ? "bg-surface-raised text-foreground" : "text-muted hover:bg-surface hover:text-foreground",
                  )}
                >
                  <section.icon className={cn("size-4", active && "text-brand")} aria-hidden />
                  {section.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
