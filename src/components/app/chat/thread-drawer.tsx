"use client";

import { MessagesSquare, X } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { ThreadLinks, ThreadListHeading, type ThreadListProps } from "./thread-list";

/**
 * SOURCE OF TRUTH KEYWORDS: ThreadDrawer, chat history drawer, conversations on phones, slide-over threads
 * WHAT:  On phones and tablets, a "Chats" button that slides the conversation list in from the left.
 * WHY:   The conversation needs the full width on small screens; a modal <dialog> gives focus trapping,
 *        Escape to close and a backdrop for free, like the app's MobileDrawer.
 * WHERE: src/components/app/chat/chat-workspace.tsx.
 */
export function ThreadDrawer({ threads, activeId, onDeleted }: Omit<ThreadListProps, "onNavigate">) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => dialogRef.current?.showModal()} className="lg:hidden">
        <MessagesSquare className="size-4" aria-hidden />
        Chats
        <span className="rounded-md bg-foreground/10 px-1.5 text-[11px] tabular-nums">{threads.length}</span>
      </Button>
      <dialog
        ref={dialogRef}
        aria-label="Conversations"
        onClick={(event) => event.target === dialogRef.current && close()}
        className="m-0 h-dvh max-h-none w-[min(86vw,320px)] border-r border-border bg-surface p-0 text-foreground backdrop:bg-background/70 backdrop:backdrop-blur-sm"
      >
        <div className="flex h-full flex-col p-3">
          <div className="flex items-center justify-between px-2 pt-2 pb-3">
            <p className="font-display text-lg font-bold tracking-tight">Chats</p>
            <button
              type="button"
              onClick={close}
              aria-label="Close conversations"
              className="inline-flex size-9 items-center justify-center rounded-xl text-subtle hover:bg-foreground/5 hover:text-foreground"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
          <ThreadListHeading count={threads.length} />
          <ThreadLinks threads={threads} activeId={activeId} onDeleted={onDeleted} onNavigate={close} />
        </div>
      </dialog>
    </>
  );
}
