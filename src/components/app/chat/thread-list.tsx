"use client";

import { ChevronDown, MessageSquareText, Plus, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteThreadAction } from "@/app/app/chat/actions";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { ThreadItem } from "@/server/chat/threads";

type ThreadListProps = { threads: ThreadItem[]; activeId: string; onDeleted: (id: string) => void };

const dayFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });

/**
 * SOURCE OF TRUTH KEYWORDS: ThreadList, conversations list, new chat button, delete thread, chat sidebar
 * WHAT:  The user's conversations with a "New chat" button; a sidebar on desktop, a collapsible panel on phones.
 * WHY:   One list component for both layouts; deleting asks for a second click instead of a modal.
 * WHERE: src/components/app/chat/chat-workspace.tsx.
 */
export function ThreadList({ threads, activeId, onDeleted }: ThreadListProps) {
  const active = threads.find((thread) => thread.id === activeId);
  return (
    <>
      <details className="group rounded-2xl border border-border bg-surface/80 lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm [&::-webkit-details-marker]:hidden">
          <span className="flex min-w-0 items-center gap-2">
            <MessageSquareText className="size-4 shrink-0 text-brand" aria-hidden />
            <span className="truncate font-medium">{active?.title ?? "New conversation"}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-xs text-subtle">
            {threads.length} {threads.length === 1 ? "chat" : "chats"}
            <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
          </span>
        </summary>
        <div className="border-t border-border p-2">
          <ThreadLinks threads={threads} activeId={activeId} onDeleted={onDeleted} />
        </div>
      </details>
      <aside aria-label="Conversations" className="hidden lg:block">
        <div className="sticky top-24">
          <ThreadLinks threads={threads} activeId={activeId} onDeleted={onDeleted} />
        </div>
      </aside>
    </>
  );
}

function ThreadLinks({ threads, activeId, onDeleted }: ThreadListProps) {
  return (
    <div className="space-y-3">
      <Link href="/app/chat" className={buttonStyles("outline", "sm", "w-full justify-start")}>
        <Plus className="size-4" aria-hidden />
        New chat
      </Link>
      {threads.length === 0 ? (
        <p className="px-2 text-xs leading-relaxed text-subtle">Your conversations will appear here.</p>
      ) : (
        <ul className="scrollbar-brand max-h-[60dvh] space-y-1 overflow-y-auto pr-1">
          <AnimatePresence initial={false}>
            {threads.map((thread) => (
              <ThreadRow key={thread.id} thread={thread} active={thread.id === activeId} onDeleted={onDeleted} />
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}

function ThreadRow({ thread, active, onDeleted }: { thread: ThreadItem; active: boolean; onDeleted: (id: string) => void }) {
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
        aria-current={active ? "page" : undefined}
        className={cn(
          "block rounded-xl border px-3 py-2.5 pr-11 transition-colors",
          active ? "border-brand/40 bg-surface-raised" : "border-transparent hover:border-border hover:bg-surface",
        )}
      >
        <span className="block truncate text-sm text-foreground">{thread.title}</span>
        <span className="block text-xs text-subtle">{dayFormat.format(new Date(thread.updatedAt))}</span>
      </Link>
      <button
        type="button"
        onClick={remove}
        onBlur={() => setConfirming(false)}
        disabled={pending}
        aria-label={confirming ? `Confirm delete "${thread.title}"` : `Delete "${thread.title}"`}
        className={cn(
          "absolute top-1/2 right-1.5 inline-flex h-8 -translate-y-1/2 items-center justify-center rounded-lg text-xs transition-all",
          confirming
            ? "bg-surface-raised px-2.5 font-medium text-danger ring-1 ring-danger/40"
            : "w-8 text-subtle opacity-100 hover:bg-danger/10 hover:text-danger lg:opacity-0 lg:group-hover/row:opacity-100 lg:focus-visible:opacity-100",
        )}
      >
        {confirming ? "Delete?" : <Trash2 className="size-4" aria-hidden />}
      </button>
    </motion.li>
  );
}
