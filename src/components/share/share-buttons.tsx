"use client";

import { Check, Link as LinkIcon, Share } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useCopy } from "@/components/ui/copy-button";
import { cn } from "@/lib/cn";

const pillStyles =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-border-strong bg-surface/70 px-4 text-sm font-medium text-foreground transition-colors hover:border-subtle hover:bg-surface-raised";

/**
 * SOURCE OF TRUTH KEYWORDS: ShareButtons, share bar, Web Share API, share on X, share on LinkedIn, copy link
 * WHAT:  Share controls for a public summary: the native share sheet when the browser has one, X,
 *        LinkedIn and copy link.
 * WHY:   Readers pass good summaries on. The native button only appears after hydration confirms
 *        `navigator.share`, so server and client render the same first frame.
 * WHERE: src/app/s/[slug]/page.tsx.
 */
export function ShareButtons({ url, title, className }: { url: string; title: string; className?: string }) {
  const canShareNatively = useSyncExternalStore(subscribeNever, hasWebShare, () => false);
  const { copied, copy } = useCopy();
  const text = `${title} (summarized by Sumz AI)`;

  return (
    <div className={cn("flex flex-wrap gap-2", className)} role="group" aria-label="Share this summary">
      {canShareNatively ? (
        <button type="button" className={pillStyles} onClick={() => navigator.share({ title, text, url }).catch(ignoreAbort)}>
          <Share aria-hidden className="size-4" />
          Share
        </button>
      ) : null}
      <a
        href={`https://x.com/intent/post?${new URLSearchParams({ text, url })}`}
        target="_blank"
        rel="noopener noreferrer"
        className={pillStyles}
        aria-label="Share on X"
      >
        <XLogo />
        <span className="hidden sm:inline">Post</span>
      </a>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url })}`}
        target="_blank"
        rel="noopener noreferrer"
        className={pillStyles}
        aria-label="Share on LinkedIn"
      >
        <LinkedInLogo />
        <span className="hidden sm:inline">LinkedIn</span>
      </a>
      <button type="button" className={pillStyles} onClick={() => copy(url)}>
        {copied ? <Check aria-hidden className="size-4 text-success" /> : <LinkIcon aria-hidden className="size-4" />}
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  );
}

function subscribeNever(): () => void {
  return () => {};
}

function hasWebShare(): boolean {
  return typeof navigator.share === "function";
}

function ignoreAbort(): void {}

function XLogo() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-3.5" fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function LinkedInLogo() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="currentColor">
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
    </svg>
  );
}
