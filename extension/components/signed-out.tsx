import { BookmarkCheck, Keyboard, ScanText } from "lucide-react";
import { useState } from "react";
import { appLinks } from "../lib/config";
import { connectStateItem, newConnectState } from "../lib/storage";
import { Badge, Button, LogoMark } from "./ui";

const POINTS = [
  { icon: ScanText, title: "Reads the page you're on", text: "Even behind a login or paywall." },
  { icon: BookmarkCheck, title: "Saved to your library", text: "Every summary lands in Sumz, ready to search and chat with." },
  { icon: Keyboard, title: "One shortcut away", text: "Alt+Shift+S, or right-click → Summarize with Sumz." },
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
      <div aria-hidden className="pointer-events-none absolute -top-32 left-1/2 size-80 -translate-x-1/2 rounded-full bg-brand-strong/25 blur-3xl" />
      <div className="relative flex flex-1 flex-col justify-center">
        <div className="flex items-center gap-2.5">
          <LogoMark className="size-9 rounded-xl" />
          <span className="font-display text-lg font-bold tracking-tight">
            Sumz <span className="text-gradient-brand">AI</span>
          </span>
        </div>
        <Badge tone="brand" className="mt-8 self-start">
          Browser extension
        </Badge>
        <h1 className="mt-3 font-display text-[28px] leading-[1.1] font-bold tracking-tight">
          The gist of any page, <span className="text-gradient-brand">right here.</span>
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">Connect your Sumz account to summarize articles without leaving the tab.</p>
        <ul className="mt-7 space-y-1">
          {POINTS.map(({ icon: Icon, title, text }, index) => (
            <li key={title} className={`flex items-start gap-3 border-l-2 py-2 pl-3.5 ${index === 0 ? "border-brand" : "border-border"}`}>
              <Icon className={`mt-0.5 size-4 shrink-0 ${index === 0 ? "text-brand" : "text-muted"}`} aria-hidden />
              <span className="min-w-0">
                <span className="block text-sm font-medium">{title}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted">{text}</span>
              </span>
            </li>
          ))}
        </ul>
        <Button className="mt-8 h-11 w-full" onClick={connect} disabled={opening}>
          Connect your Sumz account
        </Button>
        <p className="mt-4 text-center text-xs text-muted">
          No account?{" "}
          <a href={appLinks.signUp} target="_blank" rel="noreferrer" className="font-medium text-foreground underline underline-offset-4">
            Create one free
          </a>
          {" · "}
          <a href={appLinks.privacy} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-foreground">
            Privacy
          </a>
        </p>
      </div>
    </main>
  );
}
