"use client";

import type { Route } from "next";
import { ArrowRight, Search, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CommandKeyHint } from "@/components/ui/command-key-hint";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/cn";
import { httpUrl } from "@/lib/validation";
import { navGroups } from "./nav-items";

type Command = { id: string; label: string; hint: string; href: Route };

function summarizeHref(url: string): Route {
  return `/app?summarize=${encodeURIComponent(url)}`;
}

function buildCommands(query: string, showAdmin: boolean): Command[] {
  const trimmed = query.trim();
  const link = httpUrl.safeParse(trimmed);
  const summarize: Command[] = link.success ? [{ id: "summarize", label: `Summarize ${trimmed}`, hint: "New summary", href: summarizeHref(link.data) }] : [];
  const places = navGroups(showAdmin)
    .flatMap((group) => group.items.map((item) => ({ id: item.href, label: item.label, hint: group.label, href: item.href })))
    .filter((command) => command.label.toLowerCase().includes(trimmed.toLowerCase()) || link.success);
  return [...summarize, ...(link.success ? [] : places)];
}

function useCommandShortcut(open: () => void): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
}

/**
 * SOURCE OF TRUTH KEYWORDS: CommandPalette, cmd k, quick search, jump to page, summarize from anywhere
 * WHAT:  A ⌘K / Ctrl+K dialog that jumps to any section, or summarizes a pasted link.
 * WHY:   Power-user navigation; pasting a link anywhere in the app starts a summary.
 * WHERE: src/components/app/app-topbar.tsx (trigger + dialog).
 */
export function CommandPalette({ showAdmin }: { showAdmin: boolean }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const commands = useMemo(() => buildCommands(query, showAdmin), [query, showAdmin]);

  const open = useMemo(
    () => () => {
      setQuery("");
      setSelected(0);
      dialogRef.current?.showModal();
    },
    [],
  );
  useCommandShortcut(open);

  function run(command: Command | undefined) {
    if (!command) return;
    dialogRef.current?.close();
    router.push(command.href);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") setSelected((index) => Math.min(commands.length - 1, index + 1));
    else if (event.key === "ArrowUp") setSelected((index) => Math.max(0, index - 1));
    else if (event.key === "Enter") run(commands[selected]);
    else return;
    event.preventDefault();
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="flex h-10 w-full min-w-0 items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm text-subtle transition-colors hover:border-border-strong sm:w-80"
      >
        <Search className="size-4 shrink-0" aria-hidden />
        <span className="truncate">Search or paste a link</span>
        <CommandKeyHint className="ml-auto hidden sm:inline" />
      </button>
      <dialog
        ref={dialogRef}
        aria-label="Command menu"
        onClick={(event) => event.target === dialogRef.current && dialogRef.current?.close()}
        className="m-auto mt-[12vh] w-[min(92vw,560px)] overflow-hidden rounded-2xl border border-border-strong bg-surface p-0 text-foreground shadow-2xl backdrop:bg-background/70 backdrop:backdrop-blur-sm"
      >
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search className="size-4 text-subtle" aria-hidden />
          <input
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelected(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Go to a page, or paste an article link…"
            aria-label="Command"
            className="h-14 flex-1 bg-transparent text-sm outline-none placeholder:text-subtle"
          />
          <Kbd>Esc</Kbd>
        </div>
        <ul role="listbox" aria-label="Commands" className="max-h-80 overflow-y-auto p-2">
          {commands.length === 0 ? <li className="px-3 py-6 text-center text-sm text-subtle">No matches</li> : null}
          {commands.map((command, index) => (
            <li key={command.id} role="option" aria-selected={index === selected}>
              <button
                type="button"
                onMouseEnter={() => setSelected(index)}
                onClick={() => run(command)}
                className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm", index === selected ? "bg-surface-raised" : "")}
              >
                {command.id === "summarize" ? <Sparkles className="size-4 text-brand" aria-hidden /> : <ArrowRight className="size-4 text-subtle" aria-hidden />}
                <span className="min-w-0 flex-1 truncate">{command.label}</span>
                <span className="text-xs text-subtle">{command.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </dialog>
    </>
  );
}
