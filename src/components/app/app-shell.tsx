import { Plus } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { LogoMark } from "@/components/ui/logo";
import type { SessionUser } from "@/server/session";
import { usageToday } from "@/server/quota";
import { AppSidebar, type ShellUser } from "./app-sidebar";
import { CommandPalette } from "./command-palette";
import { MobileDrawer } from "./mobile-drawer";

function toShellUser(user: SessionUser): ShellUser {
  return { name: user.name, email: user.email, image: user.image ?? null, plan: user.plan };
}

/**
 * SOURCE OF TRUTH KEYWORDS: AppShell, app layout, sidebar layout, top bar, signed-in frame, page width
 * WHAT:  The signed-in frame: a sticky left sidebar on desktop, a top bar with the menu button (phones),
 *        the ⌘K command palette and the "New summary" action, then the page.
 * WHY:   The app and admin areas share one frame so navigation never jumps between sections.
 * WHERE: src/app/app/layout.tsx, src/app/admin/layout.tsx.
 */
export async function AppShell({ user, showAdmin, children }: { user: SessionUser; showAdmin: boolean; children: React.ReactNode }) {
  const usage = await usageToday(user.id);
  const shellUser = toShellUser(user);
  return (
    <div className="relative min-h-dvh lg:flex">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 bg-aurora opacity-[0.12]" />
      <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 p-3 lg:block">
        <div className="h-full rounded-3xl card-surface">
          <AppSidebar user={shellUser} usage={usage} showAdmin={showAdmin} />
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 bg-background/75 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 lg:h-20 lg:px-6">
            <MobileDrawer user={shellUser} usage={usage} showAdmin={showAdmin} />
            <LogoMark className="lg:hidden" />
            <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-2">
              <div className="min-w-0 flex-1 sm:flex-none">
                <CommandPalette showAdmin={showAdmin} />
              </div>
              <ButtonLink href="/app" size="sm" className="hidden h-10 sm:inline-flex">
                <Plus className="size-4" aria-hidden />
                New summary
              </ButtonLink>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 pt-4 pb-16 lg:px-6">{children}</main>
      </div>
    </div>
  );
}
