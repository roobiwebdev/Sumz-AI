"use client";

import { Check, ChevronDown, ClipboardCopy, FileJson, Sparkles, Terminal, type LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { buildCurlCommand, buildIntegrationPrompt, promptTargetLabel, type PromptTarget } from "@/lib/integration-prompt";
import { useCopy } from "./copy-button";

type MenuItem = { id: string; label: string; text: string; icon?: LucideIcon; mark?: string };

const AGENT_TARGETS: { target: Exclude<PromptTarget, "generic">; mark: string }[] = [
  { target: "claude-code", mark: "CC" },
  { target: "codex", mark: "Cx" },
  { target: "cursor", mark: "Cu" },
  { target: "replit", mark: "Re" },
  { target: "lovable", mark: "Lo" },
  { target: "bolt", mark: "Bo" },
  { target: "v0", mark: "v0" },
];

function buildMenu(baseUrl: string): { copy: MenuItem[]; agents: MenuItem[] } {
  return {
    copy: [
      { id: "generic", label: "Copy prompt", icon: ClipboardCopy, text: buildIntegrationPrompt("generic", baseUrl) },
      { id: "curl", label: "Copy cURL command", icon: Terminal, text: buildCurlCommand(baseUrl) },
      { id: "openapi", label: "Copy OpenAPI URL", icon: FileJson, text: `${baseUrl}/api/v1/openapi.json` },
    ],
    agents: AGENT_TARGETS.map(({ target, mark }) => ({
      id: target,
      label: promptTargetLabel(target),
      mark,
      text: buildIntegrationPrompt(target, baseUrl),
    })),
  };
}

function useCloseOnOutside(open: boolean, root: React.RefObject<HTMLDivElement | null>, close: () => void): void {
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) close();
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open, root, close]);
}

/**
 * SOURCE OF TRUTH KEYWORDS: CopyPromptButton, copy prompt, AI agent prompt, integration prompt, optimized for, split button
 * WHAT:  A split button: the main half copies the master integration prompt; the chevron opens a menu
 *        with cURL / OpenAPI copies and prompts optimized for Claude Code, Codex, Cursor, Replit,
 *        Lovable, Bolt.new and v0.
 * WHY:   Developers integrate Sumz by pasting one prompt into their AI coding tool instead of reading
 *        the docs end to end (the 21st.dev pattern).
 * WHERE: Landing developers section, /docs/api header, /app/developers header.
 */
export function CopyPromptButton({ baseUrl, className }: { baseUrl: string; className?: string }) {
  const menu = buildMenu(baseUrl);
  const [open, setOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { copied, copy } = useCopy();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const close = () => setOpen(false);
  useCloseOnOutside(open, root, close);

  useEffect(() => {
    if (open) menuRef.current?.querySelector<HTMLButtonElement>("[role=menuitem]")?.focus();
  }, [open]);

  async function copyItem(item: MenuItem) {
    await copy(item.text);
    setCopiedId(item.id);
    setOpen(false);
    trigger.current?.focus();
  }

  function onMenuKey(event: KeyboardEvent<HTMLDivElement>) {
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]") ?? []);
    const index = items.findIndex((item) => item === document.activeElement);
    if (event.key === "ArrowDown") items[(index + 1) % items.length]?.focus();
    else if (event.key === "ArrowUp") items[(index - 1 + items.length) % items.length]?.focus();
    else if (event.key === "Escape") {
      setOpen(false);
      trigger.current?.focus();
    } else return;
    event.preventDefault();
  }

  const mainCopied = copied && copiedId === "generic";
  return (
    <div ref={root} className={cn("relative inline-flex", className)}>
      <div className="inline-flex h-11 items-stretch overflow-hidden rounded-xl bg-brand-gradient text-on-brand shadow-ember">
        <button
          type="button"
          onClick={() => {
            const first = menu.copy[0];
            if (first) void copyItem(first);
          }}
          className="inline-flex items-center gap-2 px-4 text-sm font-semibold transition hover:brightness-110"
        >
          {mainCopied ? <Check className="size-4" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
          {mainCopied ? "Prompt copied" : "Copy prompt"}
        </button>
        <span aria-hidden className="w-px bg-on-brand/25" />
        <button
          ref={trigger}
          type="button"
          aria-label="More copy options"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((value) => !value)}
          className="inline-flex items-center px-3 transition hover:brightness-110"
        >
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
        </button>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? "Copied to clipboard" : ""}
      </span>
      {open ? (
        <div
          id={menuId}
          ref={menuRef}
          role="menu"
          aria-label="Copy options"
          onKeyDown={onMenuKey}
          className="absolute top-full right-0 z-50 mt-2 w-72 origin-top-right rounded-2xl border border-border-strong bg-surface p-1.5 text-foreground shadow-2xl"
        >
          {menu.copy.map((item) => (
            <MenuRow key={item.id} item={item} copied={copied && copiedId === item.id} onSelect={copyItem} />
          ))}
          <div className="my-1.5 h-px bg-border" />
          <p className="px-3 pt-1 pb-1.5 text-xs font-medium text-subtle">Optimized for</p>
          {menu.agents.map((item) => (
            <MenuRow key={item.id} item={item} copied={copied && copiedId === item.id} onSelect={copyItem} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function MenuRow({ item, copied, onSelect }: { item: MenuItem; copied: boolean; onSelect: (item: MenuItem) => void }) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      role="menuitem"
      onClick={() => onSelect(item)}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm outline-none hover:bg-surface-raised focus-visible:bg-surface-raised"
    >
      {Icon ? (
        <Icon className="size-4 text-muted" aria-hidden />
      ) : (
        <span aria-hidden className="inline-flex size-5 items-center justify-center rounded-md border border-border bg-surface-raised font-mono text-[9px] font-bold text-brand">
          {item.mark}
        </span>
      )}
      <span className="flex-1">{item.label}</span>
      {copied ? <Check className="size-4 text-success" aria-hidden /> : null}
    </button>
  );
}
