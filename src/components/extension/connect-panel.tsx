"use client";

import { Check, CheckCircle2, Puzzle, ShieldCheck, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { connectExtensionAction } from "@/app/(auth)/extension/connect/actions";
import { FormAlert } from "@/components/auth/auth-card";
import { Button, ButtonLink } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useExtensionBridge, type BridgeStatus } from "./use-extension-bridge";

type Phase = { name: "review" } | { name: "connecting" } | { name: "connected" } | { name: "cancelled" } | { name: "failed"; error: string };

const CAN = [
  "Summarize the page you're on, only when you ask it to",
  "Save those summaries to your Sumz library",
  "Show today's usage and your five latest summaries",
] as const;

const CANNOT = ["See pages you don't summarize or your browsing history", "Change your password, email or account settings"] as const;

/**
 * SOURCE OF TRUTH KEYWORDS: ConnectPanel, connect extension page, Allow, Cancel, extension permissions, consent screen
 * WHAT:  The consent screen on /extension/connect: lists what the extension can and can't do, and on Allow
 *        mints the key and hands it to the extension, then confirms.
 * WHY:   Users approve the extension explicitly from a page they're signed in to, the same pattern as OAuth
 *        consent, without the extension ever seeing their password.
 * WHERE: src/app/(auth)/extension/connect/page.tsx.
 */
export function ConnectPanel({ state }: { state: string }) {
  const bridge = useExtensionBridge(state);
  const [phase, setPhase] = useState<Phase>({ name: "review" });

  async function allow() {
    setPhase({ name: "connecting" });
    const result = await connectExtensionAction(state);
    if (!result.ok) return setPhase({ name: "failed", error: result.error });
    const stored = await bridge.deliverKey(result.key);
    setPhase(stored ? { name: "connected" } : { name: "failed", error: "The extension didn't confirm. Open it and press Connect again." });
  }

  return (
    <div aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={phase.name} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
          {phase.name === "connected" ? <Connected /> : null}
          {phase.name === "cancelled" ? <Cancelled /> : null}
          {phase.name === "review" || phase.name === "connecting" || phase.name === "failed" ? (
            <Review
              bridgeStatus={bridge.status}
              connecting={phase.name === "connecting"}
              error={phase.name === "failed" ? phase.error : null}
              onAllow={allow}
              onCancel={() => setPhase({ name: "cancelled" })}
            />
          ) : null}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Review({
  bridgeStatus,
  connecting,
  error,
  onAllow,
  onCancel,
}: {
  bridgeStatus: BridgeStatus;
  connecting: boolean;
  error: string | null;
  onAllow: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="space-y-6">
      <PermissionList title="The extension will be able to" items={CAN} tone="can" />
      <PermissionList title="It will never" items={CANNOT} tone="cannot" />
      <BridgeNotice status={bridgeStatus} />
      {error ? <FormAlert>{error}</FormAlert> : null}
      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" onClick={onCancel} disabled={connecting}>
          Cancel
        </Button>
        <Button onClick={onAllow} disabled={connecting || bridgeStatus !== "ready"}>
          {connecting ? <Spinner className="size-4 border-background border-r-transparent" /> : null}
          {connecting ? "Connecting" : "Allow"}
        </Button>
      </div>
      <p className="text-xs text-subtle">You can disconnect any time from the extension. Connecting again replaces the old key.</p>
    </div>
  );
}

function PermissionList({ title, items, tone }: { title: string; items: readonly string[]; tone: "can" | "cannot" }) {
  const Icon = tone === "can" ? Check : X;
  return (
    <div>
      <p className="text-xs font-semibold tracking-[0.16em] text-subtle uppercase">{title}</p>
      <ul className="mt-3 space-y-2.5">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-3 text-sm">
            <span className={tone === "can" ? "mt-0.5 rounded-full bg-success/15 p-1 text-success" : "mt-0.5 rounded-full bg-surface-raised p-1 text-subtle"}>
              <Icon className="size-3" aria-hidden />
            </span>
            <span className={tone === "can" ? "text-foreground" : "text-muted"}>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BridgeNotice({ status }: { status: BridgeStatus }) {
  if (status === "ready") {
    return (
      <p className="flex items-center gap-2 rounded-xl border border-success/25 bg-success/10 px-3.5 py-2.5 text-sm text-success">
        <ShieldCheck className="size-4 shrink-0" aria-hidden /> Sumz extension detected
      </p>
    );
  }
  if (status === "detecting") {
    return (
      <p className="flex items-center gap-2 rounded-xl border border-border bg-surface-raised px-3.5 py-2.5 text-sm text-muted">
        <Spinner className="size-4" /> Looking for the Sumz extension
      </p>
    );
  }
  return (
    <div className="rounded-xl border border-brand/30 bg-brand/10 px-3.5 py-3 text-sm">
      <p className="flex items-center gap-2 font-medium text-brand">
        <Puzzle className="size-4 shrink-0" aria-hidden /> We can&apos;t see the extension in this browser
      </p>
      <p className="mt-1 text-muted">
        Install it, then press Connect inside the extension. <Link href="/extension" className="text-foreground underline underline-offset-4">Install guide</Link>
      </p>
    </div>
  );
}

function Connected() {
  return (
    <div className="py-2 text-center">
      <motion.span
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-success/15 text-success"
      >
        <CheckCircle2 className="size-7" aria-hidden />
      </motion.span>
      <h2 className="mt-5 font-display text-xl font-bold">You&apos;re connected</h2>
      <p className="mt-2 text-sm text-muted">Open any article and press Summarize in the Sumz side panel, or use Alt+Shift+S. This tab closes on its own.</p>
    </div>
  );
}

function Cancelled() {
  return (
    <div className="space-y-5 py-2 text-center">
      <h2 className="font-display text-xl font-bold">Nothing was connected</h2>
      <p className="text-sm text-muted">No key was created. You can close this tab, or connect later from the extension.</p>
      <ButtonLink href="/app" variant="outline" className="w-full">
        Go to your library
      </ButtonLink>
    </div>
  );
}
