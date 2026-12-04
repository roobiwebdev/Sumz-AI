"use client";

import { ArrowUp, Square } from "lucide-react";
import { motion } from "motion/react";
import { useRef, useState } from "react";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/cn";
import { MAX_QUESTION_CHARS } from "@/lib/chat";

const MAX_TEXTAREA_PX = 176;
const LOW_QUESTIONS_SHARE = 0.2;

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
 * WHAT:  The floating question card: grows with its text, Enter sends, Shift+Enter adds a line, Stop while
 *        streaming, keyboard hints and a meter of questions left today.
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
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="mx-auto w-full max-w-3xl rounded-3xl border border-border-strong bg-surface p-2 shadow-2xl shadow-background/60 transition-[border-color,box-shadow] focus-within:border-brand/60 focus-within:ring-4 focus-within:ring-brand/10"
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
        className="block max-h-44 min-h-11 w-full resize-none bg-transparent px-3 pt-2.5 pb-1 text-base leading-6 text-foreground placeholder:text-subtle focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 sm:text-[0.95rem]"
      />
      <div className="flex items-center gap-3 pt-1 pl-3">
        <KeyHints />
        <QuestionsMeter remaining={remaining} limit={limit} />
        {busy ? <StopButton onStop={onStop} /> : <SendButton disabled={!canSend} />}
      </div>
    </form>
  );
}

function KeyHints() {
  return (
    <p className="hidden items-center gap-1.5 text-[11px] text-subtle md:flex">
      <Kbd>Enter</Kbd> send
      <span className="mx-1 text-border-strong" aria-hidden>
        ·
      </span>
      <Kbd>Shift</Kbd>+<Kbd>Enter</Kbd> new line
    </p>
  );
}

function QuestionsMeter({ remaining, limit }: { remaining: number; limit: number }) {
  const share = limit > 0 ? remaining / limit : 0;
  const low = share <= LOW_QUESTIONS_SHARE;
  return (
    <p className="flex items-center gap-2 text-[11px] text-subtle md:ml-auto">
      <span className={cn("tabular-nums", low && "font-semibold text-danger")}>
        {remaining}/{limit}
        <span className="hidden sm:inline"> questions left today</span>
        <span className="sm:hidden"> left today</span>
      </span>
      <span className="h-1 w-12 overflow-hidden rounded-full bg-foreground/10 sm:w-16">
        <motion.span className={cn("block h-full", low ? "bg-danger" : "bg-brand-gradient")} initial={false} animate={{ width: `${share * 100}%` }} />
      </span>
    </p>
  );
}

function SendButton({ disabled }: { disabled: boolean }) {
  return (
    <button
      type="submit"
      aria-label="Send question"
      disabled={disabled}
      className="ml-auto inline-flex size-10 shrink-0 items-center justify-center rounded-2xl bg-brand-gradient text-on-brand shadow-ember transition-all hover:brightness-110 active:scale-95 disabled:opacity-35 disabled:shadow-none md:ml-0"
    >
      <ArrowUp className="size-5" aria-hidden />
    </button>
  );
}

function StopButton({ onStop }: { onStop: () => void }) {
  return (
    <button
      type="button"
      onClick={onStop}
      aria-label="Stop answering"
      className="ml-auto inline-flex size-10 shrink-0 items-center justify-center rounded-2xl border border-border-strong bg-surface-raised text-foreground transition-colors hover:border-brand/60 hover:text-brand md:ml-0"
    >
      <Square className="size-3.5 fill-current" aria-hidden />
    </button>
  );
}

function placeholderFor({ disabled, configured, remaining }: { disabled: boolean; configured: boolean; remaining: number }): string {
  if (!configured) return "Chat isn't connected yet (OPENAI_API_KEY missing)";
  if (remaining === 0) return "You've used today's questions. Back at midnight UTC.";
  if (disabled) return "Summarize an article first, then ask about it";
  return "Ask about your saved articles…";
}

function resetHeight(textarea: HTMLTextAreaElement | null) {
  if (textarea) textarea.style.height = "auto";
}

function fitHeight(textarea: HTMLTextAreaElement) {
  resetHeight(textarea);
  textarea.style.height = `${Math.min(textarea.scrollHeight, MAX_TEXTAREA_PX)}px`;
}
