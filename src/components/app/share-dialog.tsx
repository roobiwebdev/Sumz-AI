"use client";

import { ArrowUpRight, Check, Copy, Eye, Globe2, Link2Off, Lock, Share2, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { shareStateAction, shareSummaryAction, unshareSummaryAction } from "@/app/app/actions";
import { FormAlert } from "@/components/auth/auth-card";
import { Button, buttonStyles } from "@/components/ui/button";
import { useCopy } from "@/components/ui/copy-button";
import { Spinner } from "@/components/ui/spinner";
import type { ShareState } from "@/server/sharing";

type Target = { id: string; title: string };

const dateFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" });
const FAILURE = "Something went wrong. Please try again.";

/**
 * SOURCE OF TRUTH KEYWORDS: ShareDialog, share summary, public link, stop sharing, view count, share modal
 * WHAT:  A modal to create, copy, open and revoke the public link for one summary, with its view count.
 * WHY:   Sharing is opt-in per summary and reversible at once; the dialog loads fresh state each time it
 *        opens so the view count is current. Built on the native <dialog> for focus trapping and Escape.
 * WHERE: src/components/app/summarizer.tsx.
 */
export function ShareDialog({
  target,
  onClose,
  onSlugChange,
}: {
  target: Target | null;
  onClose: () => void;
  onSlugChange: (id: string, slug: string | null) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (target && !dialog.open) dialog.showModal();
    if (!target && dialog.open) dialog.close();
  }, [target]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      aria-labelledby="share-dialog-title"
      className="m-auto w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-3xl p-0 text-foreground glow-card shadow-2xl backdrop:bg-background/70 backdrop:backdrop-blur-md"
    >
      {target ? <ShareDialogBody key={target.id} target={target} onSlugChange={onSlugChange} /> : null}
    </dialog>
  );
}

function ShareDialogBody({ target, onSlugChange }: { target: Target; onSlugChange: (id: string, slug: string | null) => void }) {
  const [state, setState] = useState<ShareState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    startTransition(async () => {
      const loaded = await shareStateAction(target.id);
      if (loaded) setState(loaded);
      else setError(FAILURE);
    });
  }, [target.id]);

  function run(action: (id: string) => Promise<ShareState | null>) {
    setError(null);
    startTransition(async () => {
      try {
        const next = await action(target.id);
        if (!next) throw new Error("not found");
        setState(next);
        onSlugChange(target.id, next.slug);
      } catch {
        setError(FAILURE);
      }
    });
  }

  return (
    <div className="p-6 sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-raised text-brand">
            <Share2 aria-hidden className="size-[18px]" />
          </span>
          <div className="min-w-0">
            <h2 id="share-dialog-title" className="font-display text-lg font-bold tracking-tight">
              Share summary
            </h2>
            <p className="mt-0.5 truncate text-sm text-muted">{target.title}</p>
          </div>
        </div>
        <form method="dialog">
          <button
            type="submit"
            aria-label="Close"
            className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-surface text-muted transition-colors hover:bg-surface-raised hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </form>
      </div>

      <div className="mt-6" aria-live="polite">
        {state === null ? (
          error ? null : <LoadingState />
        ) : state.url ? (
          <SharedState url={state.url} state={state} pending={pending} onStop={() => run(unshareSummaryAction)} />
        ) : (
          <PrivateState pending={pending} onShare={() => run(shareSummaryAction)} />
        )}
        {error ? (
          <div className="mt-4">
            <FormAlert>{error}</FormAlert>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center py-10">
      <Spinner />
    </div>
  );
}

function PrivateState({ pending, onShare }: { pending: boolean; onShare: () => void }) {
  return (
    <div>
      <div className="flex gap-3 rounded-2xl border border-border bg-surface-raised/70 p-4">
        <Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
        <p className="text-sm text-muted">
          This summary is private. A public link shows its title, the three sentences and a link to the original.
          Your name, email and the article text stay private.
        </p>
      </div>
      <Button onClick={onShare} disabled={pending} className="mt-5 w-full">
        {pending ? <Spinner className="size-4 border-on-brand border-r-transparent" /> : <Globe2 className="size-4" />}
        Create public link
      </Button>
    </div>
  );
}

function SharedState({ url, state, pending, onStop }: { url: string; state: ShareState; pending: boolean; onStop: () => void }) {
  const { copied, copy } = useCopy();
  return (
    <div>
      <label htmlFor="share-url" className="inline-flex items-center gap-2 font-mono text-[11px] tracking-wider text-muted uppercase">
        <span aria-hidden className="size-1.5 rounded-full bg-success" />
        Public link is live
      </label>
      <div className="mt-2 flex items-center gap-2 rounded-xl border border-border-strong bg-background/60 p-1.5 pl-4 transition-shadow focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15">
        <input
          id="share-url"
          readOnly
          value={url}
          onFocus={(event) => event.currentTarget.select()}
          className="min-w-0 flex-1 bg-transparent text-sm text-foreground focus:outline-none"
        />
        <Button size="sm" onClick={() => copy(url)} className="shrink-0">
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3">
        <Stat label="Views" value={state.viewCount.toLocaleString("en")} icon={<Eye aria-hidden className="size-3.5" />} />
        <Stat label="Shared" value={state.sharedAt ? dateFormat.format(new Date(state.sharedAt)) : "Today"} icon={<Globe2 aria-hidden className="size-3.5" />} />
      </dl>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <a href={url} target="_blank" rel="noopener noreferrer" className={buttonStyles("outline", "md", "sm:flex-1")}>
          Open page
          <ArrowUpRight aria-hidden className="size-4" />
        </a>
        <Button variant="ghost" onClick={onStop} disabled={pending} className="text-danger hover:bg-danger/10 hover:text-danger sm:flex-1">
          {pending ? <Spinner className="size-4 border-danger border-r-transparent" /> : <Link2Off className="size-4" />}
          Stop sharing
        </Button>
      </div>
      <p className="mt-3 text-center text-xs text-subtle">Stopping kills the link at once. Sharing again makes a new link.</p>
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-surface-raised/70 px-4 py-3">
      <dt className="flex items-center gap-1.5 text-xs text-muted">
        {icon}
        {label}
      </dt>
      <dd className="mt-1 font-display text-lg font-bold whitespace-nowrap tabular-nums sm:text-xl">{value}</dd>
    </div>
  );
}
