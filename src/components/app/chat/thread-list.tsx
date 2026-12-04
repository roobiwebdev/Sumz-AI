"use client";

import { MessageSquareText, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteThreadAction } from "@/app/app/chat/actions";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import type { ThreadItem } from "@/server/chat/threads";

export type ThreadListProps = { threads: ThreadItem[]; activeId: string; onDeleted: (id: string) => void; onNavigate?: () => void };

const dayFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });

/**
 * SOURCE OF TRUTH KEYWORDS: ThreadColumn, conversations column, chat sidebar, thread card column
 * WHAT:  The desktop column of the user's conversations, as a card beside the active conversation.
 * WHERE: src/components/app/chat/chat-workspace.tsx (phones use ThreadDrawer instead).
 */
export function ThreadColumn(props: ThreadListProps) {
  return (
    <Card className="hidden min-h-0 flex-col p-3 lg:flex">
      <ThreadListHeading count={props.threads.length} />
      <ThreadLinks {...props} />
    </Card>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: ThreadListHeading, conversations label, chat count
 * WHAT:  The small "Conversations · n" label above a thread list.
 * WHERE: ThreadColumn, ThreadDrawer.
 */
export function ThreadListHeading({ count }: { count: number }) {
  return (
    <p className="flex items-center justify-between px-2 pt-1 pb-3 font-mono text-[11px] tracking-wider text-subtle uppercase">
      Conversations
      <span className="tabular-nums">{count}</span>
    </p>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: ThreadLinks, conversations list, delete thread, active thread
 * WHAT:  The scrollable list of conversations; deleting asks for a second click instead of a modal.
 * WHY:   One list for the desktop column and the phone drawer.
 * WHERE: ThreadColumn, ThreadDrawer.
 */
export function ThreadLinks({ threads, activeId, onDeleted, onNavigate }: ThreadListProps) {
  if (threads.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-4 py-8 text-center">
        <MessageSquareText className="size-5 text-subtle" aria-hidden />
        <p className="text-xs leading-relaxed text-subtle">Your conversations will appear here.</p>
      </div>
    );
  }
  return (
    <ul className="scrollbar-brand -mr-1 min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
      <AnimatePresence initial={false}>
        {threads.map((thread) => (
          <ThreadRow key={thread.id} thread={thread} active={thread.id === activeId} onDeleted={onDeleted} onNavigate={onNavigate} />
        ))}
      </AnimatePresence>
    </ul>
  );
}

type ThreadRowProps = { thread: ThreadItem; active: boolean; onDeleted: (id: string) => void; onNavigate?: () => void };

function ThreadRow({ thread, active, onDeleted, onNavigate }: ThreadRowProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  function remove() {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    startTransition(async () => {
      const result = await deleteThreadAction(thread.id);
      if (!result.ok) return;
      onDeleted(thread.id);
      if (active) router.push("/app/chat");
    });
  }

  return (
    <motion.li layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -16 }} className="group/row relative">
      <Link
        href={`/app/chat/${thread.id}`}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative block rounded-2xl px-3 py-2.5 pr-11 transition-colors",
          active ? "bg-surface-raised ring-1 ring-border-strong" : "hover:bg-foreground/5",
        )}
      >
        {active ? <span aria-hidden className="absolute top-3 bottom-3 left-0 w-0.5 rounded-full bg-brand" /> : null}
        <span className={cn("block truncate text-sm", active ? "font-semibold text-foreground" : "text-foreground/85")}>{thread.title}</span>
        <span className="mt-0.5 block text-[11px] text-subtle">{dayFormat.format(new Date(thread.updatedAt))}</span>
      </Link>
      <button
        type="button"
        onClick={remove}
        onBlur={() => setConfirming(false)}
        disabled={pending}
        aria-label={confirming ? `Confirm delete "${thread.title}"` : `Delete "${thread.title}"`}
        className={cn(
          "absolute top-1/2 right-1.5 inline-flex h-8 -translate-y-1/2 items-center justify-center rounded-xl text-xs transition-all",
          confirming
            ? "bg-danger/10 px-2.5 font-semibold text-danger ring-1 ring-danger/40"
            : "w-8 text-subtle opacity-100 hover:bg-danger/10 hover:text-danger lg:opacity-0 lg:group-hover/row:opacity-100 lg:focus-visible:opacity-100",
        )}
      >
        {confirming ? "Delete?" : <Trash2 className="size-4" aria-hidden />}
      </button>
    </motion.li>
  );
}
