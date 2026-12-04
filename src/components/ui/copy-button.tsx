"use client";

import { Check, Copy } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { IconButton } from "./icon-button";

const COPIED_RESET_MS = 2000;

/**
 * SOURCE OF TRUTH KEYWORDS: useCopy, copy to clipboard, clipboard, copied state, copy link
 * WHAT:  Copies text to the clipboard and reports `copied` for two seconds afterwards.
 * WHY:   Every copy control (icon button, share bar, share dialog) shows the same confirmation and
 *        survives a blocked clipboard without throwing.
 * WHERE: CopyButton, ShareButtons, the library share dialog.
 */
export function useCopy(): { copied: boolean; copy: (text: string) => Promise<void> } {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), COPIED_RESET_MS);
  }, []);
  return { copied, copy };
}

/**
 * SOURCE OF TRUTH KEYWORDS: CopyButton, copy icon button, copy summary, copy link, clipboard button
 * WHAT:  A round icon button that copies `text` and flips to a check mark.
 * WHY:   One look for every "copy" icon in the app.
 * WHERE: Library summary card and list rows.
 */
export function CopyButton({ text, label, className }: { text: string; label: string; className?: string }) {
  const { copied, copy } = useCopy();
  return (
    <IconButton label={copied ? "Copied" : label} onClick={() => copy(text)} className={className}>
      {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
    </IconButton>
  );
}
