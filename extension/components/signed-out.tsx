import { BookmarkCheck, Keyboard, ScanText } from "lucide-react";
import { useState } from "react";
import { appLinks } from "../lib/config";
import { connectStateItem, newConnectState } from "../lib/storage";
import { Button, LogoMark } from "./ui";

const POINTS = [
  { icon: ScanText, text: "Reads the article you're on, even behind a login" },
  { icon: BookmarkCheck, text: "Saves every summary to your Sumz library" },
  { icon: Keyboard, text: "Alt+Shift+S or right-click → Summarize with Sumz" },
] as const;

/**
 * SOURCE OF TRUTH KEYWORDS: SignedOut, Connect button, connect state, connect flow start
 * WHAT:  The first-run screen. Connect creates a one-time state, saves it, and opens the app's consent page.
 * WHY:   The connect content script only accepts a key whose state matches this one, so a key can't be
 *        planted by a page the user didn't start from here.
 * WHERE: extension/components/app.tsx.
 */
export function SignedOut() {
  const [opening, setOpening] = useState(false);

  async function connect() {
    setOpening(true);
    const state = newConnectState();
    await connectStateItem.setValue(state);
    await browser.tabs.create({ url: appLinks.connect(state) });
    setOpening(false);
  }

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden px-5 py-8">
      <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 size-72 -translate-x-1/2 rounded-full bg-brand/25 blur-3xl" />
      <div className="relative flex flex-1 flex-col justify-center">
        <LogoMark className="size-12 rounded-2xl" />
        <h1 className="mt-6 font-display text-3xl leading-tight font-bold tracking-tight">
          The gist of any page, <span className="text-gradient-brand">right here.</span>
        </h1>
        <p className="mt-3 text-sm text-muted">Connect your Sumz account to summarize articles without leaving the tab.</p>
        <ul className="mt-7 space-y-3">
          {POINTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-3 text-sm">
              <span className="rounded-lg border border-border bg-surface-raised p-1.5 text-brand">
                <Icon className="size-4" aria-hidden />
              </span>
              <span className="pt-1 text-foreground/90">{text}</span>
            </li>
          ))}
        </ul>
        <Button className="mt-8 h-11 w-full" onClick={connect} disabled={opening}>
          Connect your Sumz account
        </Button>
        <p className="mt-4 text-center text-xs text-subtle">
          No account?{" "}
          <a href={appLinks.signUp} target="_blank" rel="noreferrer" className="text-foreground underline underline-offset-4">
            Create one free
          </a>
          {" · "}
          <a href={appLinks.privacy} target="_blank" rel="noreferrer" className="underline underline-offset-4">
            Privacy
          </a>
        </p>
      </div>
    </main>
  );
}
