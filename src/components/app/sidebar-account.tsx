"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import type { ShellUser } from "./app-sidebar";

function initialsOf(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/**
 * SOURCE OF TRUTH KEYWORDS: SidebarAccount, account card, avatar, sign out, current user
 * WHAT:  The signed-in user's avatar, name and plan at the foot of the sidebar, with sign out.
 * WHERE: src/components/app/app-sidebar.tsx.
 */
export function SidebarAccount({ user }: { user: ShellUser }) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="mt-4 flex items-center gap-3 border-t border-border px-1 pt-4">
      {user.image ? (
        // eslint-disable-next-line @next/next/no-img-element -- Google avatars, no optimisation needed
        <img src={user.image} alt="" className="size-9 rounded-full" referrerPolicy="no-referrer" />
      ) : (
        <span className="inline-flex size-9 items-center justify-center rounded-full bg-brand-gradient text-xs font-bold text-on-brand">{initialsOf(user.name)}</span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{user.name}</p>
        <p className="truncate text-xs text-subtle capitalize">{user.plan} plan</p>
      </div>
      <button
        type="button"
        onClick={signOut}
        disabled={signingOut}
        aria-label="Sign out"
        title="Sign out"
        className="inline-flex size-8 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-surface-raised hover:text-foreground disabled:opacity-50"
      >
        <LogOut className="size-4" aria-hidden />
      </button>
    </div>
  );
}
