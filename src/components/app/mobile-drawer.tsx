"use client";

import { Menu, X } from "lucide-react";
import { useRef } from "react";
import { AppSidebar, type ShellUsage, type ShellUser } from "./app-sidebar";

/**
 * SOURCE OF TRUTH KEYWORDS: MobileDrawer, mobile navigation, hamburger menu, slide-over sidebar
 * WHAT:  On phones and tablets, a menu button that slides the sidebar in from the left.
 * WHERE: src/components/app/app-topbar.tsx.
 */
export function MobileDrawer({ user, usage, showAdmin }: { user: ShellUser; usage: ShellUsage; showAdmin: boolean }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();
  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        aria-label="Open menu"
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface lg:hidden"
      >
        <Menu className="size-4" aria-hidden />
      </button>
      <dialog
        ref={dialogRef}
        aria-label="Menu"
        onClick={(event) => event.target === dialogRef.current && close()}
        className="m-0 h-dvh max-h-none w-[min(86vw,300px)] border-r border-border bg-surface p-0 text-foreground backdrop:bg-background/70 backdrop:backdrop-blur-sm"
      >
        <button type="button" onClick={close} aria-label="Close menu" className="absolute top-4 right-4 inline-flex size-8 items-center justify-center rounded-lg text-subtle hover:bg-surface-raised">
          <X className="size-4" aria-hidden />
        </button>
        <AppSidebar user={user} usage={usage} showAdmin={showAdmin} onNavigate={close} />
      </dialog>
    </>
  );
}
