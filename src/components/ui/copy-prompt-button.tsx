"use client";

import { Check, ChevronDown, ClipboardCopy, FileJson, Sparkles, Terminal, type LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { buildCurlCommand, buildIntegrationPrompt, isPromptTarget, promptTargetLabel, type PromptTarget } from "@/lib/integration-prompt";
import { AgentLogo } from "./agent-logos";
import { useCopy } from "./copy-button";

type AgentTarget = Exclude<PromptTarget, "generic">;
type MenuItem = { id: string; label: string; text: string; icon?: LucideIcon; agent?: AgentTarget; target?: PromptTarget };

const AGENT_TARGETS: AgentTarget[] = ["claude-code", "codex", "cursor", "replit", "lovable", "bolt", "v0"];

function buildMenu(baseUrl: string): { copy: MenuItem[]; agents: MenuItem[] } {
  return {
    copy: [
      { id: "generic", label: "Copy prompt", icon: ClipboardCopy, target: "generic", text: buildIntegrationPrompt("generic", baseUrl) },
      { id: "curl", label: "Copy cURL command", icon: Terminal, text: buildCurlCommand(baseUrl) },
      { id: "openapi", label: "Copy OpenAPI URL", icon: FileJson, text: `${baseUrl}/api/v1/openapi.json` },
    ],
    agents: AGENT_TARGETS.map((target) => ({
      id: target,
      label: promptTargetLabel(target),
      agent: target,
      target,
      text: buildIntegrationPrompt(target, baseUrl),
    })),
  };
}

const TARGET_STORAGE_KEY = "sumz-prompt-target";
const targetListeners = new Set<() => void>();

function readTarget(): PromptTarget {
  try {
    const stored = localStorage.getItem(TARGET_STORAGE_KEY);
    return isPromptTarget(stored) ? stored : "generic";
  } catch {
    return "generic";
  }
}

function saveTarget(target: PromptTarget): void {
  try {
    localStorage.setItem(TARGET_STORAGE_KEY, target);
  } catch {
    // Private mode: the choice still applies until the page reloads.
  }
  targetListeners.forEach((listener) => listener());
}

function subscribeTarget(listener: () => void): () => void {
  targetListeners.add(listener);
  return () => targetListeners.delete(listener);
}

function usePromptTarget(): PromptTarget {
  return useSyncExternalStore(subscribeTarget, readTarget, () => "generic");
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
 * WHAT:  A split button: the main half copies the integration prompt for the selected tool and shows that
 *        tool's logo ("Copy for Cursor"); the chevron opens a menu with cURL / OpenAPI copies and the
 *        tools (Claude Code, Codex, Cursor, Replit, Lovable, Bolt.new, v0). Picking a tool selects it,
 *        copies its prompt and is remembered per browser; every button on the page stays in sync.
 * WHY:   Developers integrate Sumz by pasting one prompt into their AI coding tool instead of reading
 *        the docs end to end (the 21st.dev pattern).
 * WHERE: Landing developers section, /docs/api header, /app/developers header.
 */
export function CopyPromptButton({ baseUrl, className }: { baseUrl: string; className?: string }) {
  const menu = buildMenu(baseUrl);
  const selected = usePromptTarget();
  const selectedItem = [...menu.copy, ...menu.agents].find((item) => item.target === selected) ?? menu.copy[0];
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
    if (item.target) saveTarget(item.target);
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

  const mainCopied = copied && copiedId === selectedItem?.id;
  const selectedAgent = selectedItem?.agent;
  const mainLabel = selectedAgent ? `Copy for ${promptTargetLabel(selectedAgent)}` : "Copy prompt";
  return (
    <div ref={root} className={cn("relative inline-flex", className)}>
      <div className="inline-flex h-11 items-stretch overflow-hidden rounded-xl bg-brand-gradient text-on-brand shadow-ember">
        <button
          type="button"
          onClick={() => {
            if (selectedItem) void copyItem(selectedItem);
          }}
          className="inline-flex items-center gap-2 pr-4 pl-3 text-sm font-semibold transition hover:brightness-110"
        >
          {mainCopied ? (
            <Check className="size-4" aria-hidden />
          ) : selectedAgent ? (
            <span className="inline-flex size-6 items-center justify-center rounded-md bg-background text-foreground shadow-sm">
              <AgentLogo target={selectedAgent} className="size-4" />
            </span>
          ) : (
            <Sparkles className="size-4" aria-hidden />
          )}
          {mainCopied ? "Prompt copied" : mainLabel}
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
            <MenuRow key={item.id} item={item} copied={copied && copiedId === item.id} selected={item.target === selected} onSelect={copyItem} />
          ))}
          <div className="my-1.5 h-px bg-border" />
          <p className="px-3 pt-1 pb-1.5 text-xs font-medium text-subtle">Optimized for</p>
          {menu.agents.map((item) => (
            <MenuRow key={item.id} item={item} copied={copied && copiedId === item.id} selected={item.target === selected} onSelect={copyItem} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function MenuRow({ item, copied, selected, onSelect }: { item: MenuItem; copied: boolean; selected: boolean; onSelect: (item: MenuItem) => void }) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      role="menuitem"
      aria-current={selected ? "true" : undefined}
      onClick={() => onSelect(item)}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm outline-none hover:bg-surface-raised focus-visible:bg-surface-raised",
        selected && "bg-surface-raised",
      )}
    >
      {item.agent ? (
        <AgentLogo target={item.agent} className="size-5 shrink-0 text-foreground" />
      ) : Icon ? (
        <Icon className="size-5 shrink-0 p-0.5 text-muted" aria-hidden />
      ) : null}
      <span className="flex-1">{item.label}</span>
      {copied ? (
        <Check className="size-4 text-success" aria-hidden />
      ) : selected ? (
        <span className="text-[11px] font-medium text-brand">Selected</span>
      ) : null}
    </button>
  );
}
