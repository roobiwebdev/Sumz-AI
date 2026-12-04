import { LogOut } from "lucide-react";
import { useState } from "react";
import type { MeResponse } from "../lib/contract";
import { Button, LogoMark } from "./ui";
import { disconnect } from "./use-account";

/**
 * SOURCE OF TRUTH KEYWORDS: Header, usage meter, daily limit, Disconnect, signed-in user
 * WHAT:  Panel header: logo, who is signed in, today's usage bar and the Disconnect button.
 * WHERE: extension/components/panel.tsx.
 */
export function Header({ apiKey, profile }: { apiKey: string; profile: MeResponse | null }) {
  const [leaving, setLeaving] = useState(false);
  const usage = profile?.usage;
  const percent = usage ? Math.min(100, Math.round((usage.used / Math.max(1, usage.limit)) * 100)) : 0;

  async function onDisconnect() {
    setLeaving(true);
    await disconnect(apiKey);
  }

  return (
    <header className="sticky top-0 z-10 border-b border-border/70 bg-background/80 px-4 pt-3 pb-3 backdrop-blur-xl">
      <div className="flex items-center gap-2.5">
        <LogoMark />
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm leading-tight font-bold">
            Sumz <span className="text-gradient-brand">AI</span>
          </p>
          <p className="truncate text-xs text-subtle">{profile ? profile.user.email : "Loading account"}</p>
        </div>
        <Button variant="ghost" className="h-8 px-2.5 text-xs" onClick={onDisconnect} disabled={leaving} title="Disconnect this browser from your Sumz account">
          <LogOut className="size-3.5" aria-hidden />
          Disconnect
        </Button>
      </div>
      <div className="mt-3">
        <div className="flex justify-between text-[11px] text-subtle">
          <span>Today</span>
          <span>{usage ? `${usage.used} of ${usage.limit} summaries` : "–"}</span>
        </div>
        <div
          className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-raised"
          role="progressbar"
          aria-label="Summaries used today"
          aria-valuemin={0}
          aria-valuemax={usage?.limit ?? 0}
          aria-valuenow={usage?.used ?? 0}
        >
          <div className="h-full rounded-full bg-brand-gradient transition-[width] duration-500" style={{ width: `${percent}%` }} />
        </div>
      </div>
    </header>
  );
}
