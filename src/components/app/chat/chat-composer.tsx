"use client";

import { ArrowUp, Square } from "lucide-react";
import { motion } from "motion/react";
import { useRef, useState } from "react";
import { MAX_QUESTION_CHARS } from "@/lib/chat";

const MAX_TEXTAREA_PX = 176;

type ChatComposerProps = {
  busy: boolean;
  disabled: boolean;
  remaining: number;
  limit: number;
  configured: boolean;
  onSubmit: (text: string) => void;
  onStop: () => void;
};

/**
 * SOURCE OF TRUTH KEYWORDS: ChatComposer, chat input, textarea, enter to send, stop button, questions left
 * WHAT:  The question box: grows with its text, Enter sends, Shift+Enter adds a line, Stop while streaming,
 *        and a meter of questions left today.
 * WHY:   Keyboard-first like every chat app people already know; the meter explains a quota error before
 *        it happens.
 * WHERE: src/components/app/chat/chat-view.tsx.
 */
export function ChatComposer({ busy, disabled, remaining, limit, configured, onSubmit, onStop }: ChatComposerProps) {
  const [text, setText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const canSend = !busy && !disabled && text.trim().length > 0;

  function submit() {
    if (!canSend) return;
    onSubmit(text.trim());
    setText("");
    resetHeight(textareaRef.current);
  }

  return (
    <div className="border-t border-border/70 bg-background/40 px-3 pt-3 pb-2 sm:px-4">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="flex items-end gap-2 rounded-2xl border border-border-strong bg-surface px-3 py-2 transition-colors focus-within:border-brand/70 focus-within:ring-4 focus-within:ring-brand/10"
      >
        <label htmlFor="chat-question" className="sr-only">
          Ask a question about your library
        </label>
        <textarea
          id="chat-question"
          ref={textareaRef}
          rows={1}
          value={text}
          maxLength={MAX_QUESTION_CHARS}
          disabled={disabled}
          placeholder={placeholderFor({ disabled, configured, remaining })}
          onChange={(event) => {
            setText(event.target.value);
            fitHeight(event.target);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              submit();
            }
          }}
          className="max-h-44 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-base leading-6 text-foreground placeholder:text-subtle focus:outline-none disabled:opacity-60 sm:text-sm"
        />
        {busy ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop answering"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-border-strong bg-surface-raised text-foreground transition-colors hover:border-brand/60"
          >
            <Square className="size-3.5 fill-current" />
          </button>
        ) : (
          <button
            type="submit"
            aria-label="Send question"
            disabled={!canSend}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-background transition-all hover:brightness-110 disabled:opacity-40"
          >
            <ArrowUp className="size-5" />
          </button>
        )}
      </form>
      <div className="mt-2 flex items-center justify-between gap-3 px-1 text-[0.7rem] text-subtle">
        <span className="hidden sm:inline">Enter to send · Shift+Enter for a new line</span>
        <span className="flex items-center gap-2 sm:ml-auto">
          {remaining} of {limit} questions left today
          <span className="h-1 w-16 overflow-hidden rounded-full bg-surface-raised">
            <motion.span className="block h-full bg-brand-gradient" initial={false} animate={{ width: `${(remaining / limit) * 100}%` }} />
          </span>
        </span>
      </div>
    </div>
  );
}

function placeholderFor({ disabled, configured, remaining }: { disabled: boolean; configured: boolean; remaining: number }): string {
  if (!configured) return "Chat isn't connected yet (OPENAI_API_KEY missing)";
  if (remaining === 0) return "You've used today's questions. Back at midnight UTC.";
  if (disabled) return "Summarize an article first, then ask about it";
  return "Ask anything about what you've saved…";
}

function resetHeight(textarea: HTMLTextAreaElement | null) {
  if (textarea) textarea.style.height = "auto";
}

function fitHeight(textarea: HTMLTextAreaElement) {
  resetHeight(textarea);
  textarea.style.height = `${Math.min(textarea.scrollHeight, MAX_TEXTAREA_PX)}px`;
}
