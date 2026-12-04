import { Logo } from "@/components/ui/logo";
import type { SessionUser } from "@/server/session";
import { AppNav } from "./app-nav";
import { UserMenu } from "./user-menu";

/**
 * SOURCE OF TRUTH KEYWORDS: AppShell, app layout, signed-in header, app chrome, page width
 * WHAT:  The signed-in page frame: background glow, sticky header with logo, section tabs and user menu.
 * WHY:   The app and admin areas share one frame so navigation never jumps between sections.
 * WHERE: src/app/app/layout.tsx, src/app/admin/layout.tsx.
 */
export function AppShell({ user, showAdmin, wide = false, children }: { user: SessionUser; showAdmin: boolean; wide?: boolean; children: React.ReactNode }) {
  const width = wide ? "max-w-6xl" : "max-w-4xl";
  return (
    <div className="relative min-h-dvh">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[480px] bg-grid opacity-25" />
      <div className="pointer-events-none absolute top-0 left-1/2 -z-10 h-80 w-full max-w-2xl -translate-x-1/2 bg-aurora opacity-15" />
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/70 backdrop-blur-xl">
        <div className={`mx-auto flex h-16 ${width} items-center justify-between gap-4 px-4`}>
          <Logo href="/app" />
          <div className="hidden md:block">
            <AppNav showAdmin={showAdmin} />
          </div>
          <UserMenu name={user.name} email={user.email} image={user.image ?? null} />
        </div>
        <div className="px-4 pb-3 md:hidden">
          <AppNav showAdmin={showAdmin} />
        </div>
      </header>
      <main className={`mx-auto ${width} px-4 py-10 sm:py-14`}>{children}</main>
    </div>
  );
}
