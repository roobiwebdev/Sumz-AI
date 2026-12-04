import type { Route } from "next";
import { BookOpen, Code2, Download, FileCode2, MessageSquareText, Puzzle, Shield, type LucideIcon } from "lucide-react";

export type NavItem = { href: Route; label: string; icon: LucideIcon; exact?: boolean };
export type NavGroup = { label: string; items: NavItem[] };

const MAIN: NavGroup = {
  label: "Main",
  items: [
    { href: "/app", label: "Library", icon: BookOpen, exact: true },
    { href: "/app/chat", label: "Chat", icon: MessageSquareText },
    { href: "/app/import", label: "Import", icon: Download },
  ],
};

const BUILD: NavGroup = {
  label: "Build",
  items: [
    { href: "/app/developers", label: "Developers", icon: Code2 },
    { href: "/docs/api", label: "API docs", icon: FileCode2 },
    { href: "/extension", label: "Extension", icon: Puzzle },
  ],
};

const SYSTEM: NavGroup = { label: "System", items: [{ href: "/admin", label: "Admin", icon: Shield }] };

/**
 * SOURCE OF TRUTH KEYWORDS: navGroups, NavItem, app navigation, sidebar sections, isNavActive
 * WHAT:  Every signed-in destination, grouped as the sidebar shows them; System only for admins.
 * WHY:   The sidebar, the mobile drawer and the ⌘K command palette list the same places.
 * WHERE: app-sidebar.tsx, command-palette.tsx.
 */
export function navGroups(showAdmin: boolean): NavGroup[] {
  return showAdmin ? [MAIN, BUILD, SYSTEM] : [MAIN, BUILD];
}

export function isNavActive(pathname: string, item: NavItem): boolean {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}
