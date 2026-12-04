"use client";

import type { Route } from "next";
import { LayoutDashboard, ScrollText, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { segmentedItem, segmentedTrack } from "./segmented-styles";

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
 * SOURCE OF TRUTH KEYWORDS: AdminNav, admin sections, Overview Users Audit, admin tabs, admin sub navigation
 * WHAT:  The admin section switcher (Overview, Users, Audit log) as a segmented control.
 * WHY:   Keeps the three admin pages one click apart; links, so every section has its own URL.
 * WHERE: AdminPageHeader.
 */
export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin sections" className={segmentedTrack}>
      {SECTIONS.map((section) => {
        const active = isActive(pathname, section);
        return (
          <Link key={section.href} href={section.href} aria-current={active ? "page" : undefined} className={segmentedItem(active, "sm")}>
            <section.icon className="size-3.5" aria-hidden />
            {section.label}
          </Link>
        );
      })}
    </nav>
  );
}
