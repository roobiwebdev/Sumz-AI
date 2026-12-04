import { LoaderCircle, LogOut } from "lucide-react";
import { useState } from "react";
import type { ExtensionUsage, MeResponse } from "../lib/contract";
import { Button, LogoMark } from "./ui";
import { disconnect } from "./use-account";

/**
 * SOURCE OF TRUTH KEYWORDS: Header, usage meter, daily limit, Disconnect, signed-in user, logo header
 * WHAT:  Panel header: small logo, who is signed in, the Disconnect button and today's usage tile.
 * WHERE: extension/components/panel.tsx.
 */
export function Header({ apiKey, profile }: { apiKey: string; profile: MeResponse | null }) {
  const [leaving, setLeaving] = useState(false);

  async function onDisconnect() {
    setLeaving(true);
    await disconnect(apiKey);
  }

  return (
    <header className="sticky top-0 z-10 border-b border-border bg-background/85 px-4 pt-3 pb-3 backdrop-blur-xl">
      <div className="flex items-center gap-2.5">
        <LogoMark />
        <div className="min-w-0 flex-1">
          <p className="font-display text-[15px] leading-tight font-bold tracking-tight">
            Sumz <span className="text-gradient-brand">AI</span>
          </p>
          <p className="truncate text-xs text-muted">{profile ? profile.user.email : "Loading account…"}</p>
        </div>
        <Button variant="ghost" className="h-8 rounded-lg px-2.5 text-xs" onClick={onDisconnect} disabled={leaving} title="Disconnect this browser from your Sumz account">
          {leaving ? <LoaderCircle className="size-3.5 animate-spin" aria-hidden /> : <LogOut className="size-3.5" aria-hidden />}
          {leaving ? "Disconnecting…" : "Disconnect"}
        </Button>
      </div>
      <UsageMeter usage={profile?.usage ?? null} />
    </header>
  );
}

function UsageMeter({ usage }: { usage: ExtensionUsage | null }) {
  const percent = usage ? Math.min(100, Math.round((usage.used / Math.max(1, usage.limit)) * 100)) : 0;
  return (
    <div className="mt-3 rounded-2xl border border-border bg-surface-raised px-3 py-2.5">
      <div className="flex items-baseline justify-between text-xs">
        <span className="text-muted">Today</span>
        <span className="font-mono text-foreground tabular-nums">{usage ? `${usage.used} / ${usage.limit}` : "– / –"}</span>
      </div>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-foreground/8"
        role="progressbar"
        aria-label="Summaries used today"
        aria-valuemin={0}
        aria-valuemax={usage?.limit ?? 0}
        aria-valuenow={usage?.used ?? 0}
      >
        <div className="h-full rounded-full bg-brand-gradient transition-[width] duration-500 ease-out-soft" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
