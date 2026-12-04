"use client";

import { Ban, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { banUserAction, unbanUserAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { BAN_DURATIONS, type BanDuration } from "@/lib/ban-durations";

type Target = { id: string; email: string; banned: boolean };

/**
 * SOURCE OF TRUTH KEYWORDS: ModerateUserButton, ban dialog, unban dialog, confirm dialog, ban reason, ban duration
 * WHAT:  A Ban / Unban button that opens a confirm dialog (reason, duration) and calls the server action.
 * WHY:   Banning signs the user out everywhere, so it needs an explicit confirm and a recorded reason.
 *        The native <dialog> gives focus trapping, Escape to close and a backdrop for free. When
 *        moderation isn't allowed (self, other admins) the button is disabled with the reason as a hint.
 * WHERE: /admin/users, /admin/users/[id].
 */
export function ModerateUserButton({ target, blockedReason, size = "sm" }: { target: Target; blockedReason: string | null; size?: "sm" | "md" }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const hintId = useId();
  const label = target.banned ? "Unban" : "Ban";
  return (
    <>
      <Button
        variant={target.banned ? "outline" : "danger"}
        size={size}
        disabled={blockedReason !== null}
        title={blockedReason ?? undefined}
        aria-describedby={blockedReason ? hintId : undefined}
        aria-label={`${label} ${target.email}`}
        onClick={() => dialogRef.current?.showModal()}
      >
        {target.banned ? <ShieldCheck className="size-4" aria-hidden /> : <Ban className="size-4" aria-hidden />}
        {label}
      </Button>
      {blockedReason ? (
        <span id={hintId} className="sr-only">
          {blockedReason}
        </span>
      ) : null}
      <dialog
        ref={dialogRef}
        aria-labelledby={`${hintId}-title`}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-border-strong bg-surface p-0 text-foreground shadow-2xl backdrop:bg-background/70 backdrop:backdrop-blur-sm"
      >
        <ModerationForm target={target} titleId={`${hintId}-title`} onDone={() => dialogRef.current?.close()} />
      </dialog>
    </>
  );
}

function ModerationForm({ target, titleId, onDone }: { target: Target; titleId: string; onDone: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [duration, setDuration] = useState<BanDuration>("7");

  function submit(formData: FormData) {
    const reason = String(formData.get("reason") ?? "");
    setError(null);
    startTransition(async () => {
      const result = target.banned
        ? await unbanUserAction({ userId: target.id, reason })
        : await banUserAction({ userId: target.id, reason, duration });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onDone();
      router.refresh();
    });
  }

  return (
    <form action={submit} className="space-y-5 p-6 sm:p-7">
      <div>
        <span
          aria-hidden
          className={
            target.banned
              ? "mb-4 inline-flex size-11 items-center justify-center rounded-2xl border border-success/30 bg-success/10 text-success"
              : "mb-4 inline-flex size-11 items-center justify-center rounded-2xl border border-danger/30 bg-danger/10 text-danger"
          }
        >
          {target.banned ? <ShieldCheck className="size-5" /> : <Ban className="size-5" />}
        </span>
        <h2 id={titleId} className="font-display text-xl font-bold tracking-tight">
          {target.banned ? "Unban this user?" : "Ban this user?"}
        </h2>
        <p className="mt-1.5 text-sm text-muted [overflow-wrap:anywhere]">
          {target.banned ? (
            <>
              <span className="text-foreground">{target.email}</span> will be able to sign in and use their API keys again.
            </>
          ) : (
            <>
              <span className="text-foreground">{target.email}</span> is signed out everywhere right away and can&apos;t sign in or use API keys until
              the ban ends.
            </>
          )}
        </p>
      </div>
      <div className="space-y-1.5">
        <label htmlFor={`${titleId}-reason`} className="text-sm font-medium">
          {target.banned ? "Note (optional)" : "Reason"}
        </label>
        <textarea
          id={`${titleId}-reason`}
          name="reason"
          required={!target.banned}
          minLength={target.banned ? undefined : 3}
          maxLength={500}
          rows={3}
          placeholder={target.banned ? "Why the ban is lifted" : "Shown in the audit log, e.g. abusive automated traffic"}
          className="w-full resize-none rounded-xl border border-border bg-surface-raised px-3.5 py-2.5 text-sm placeholder:text-muted focus:border-brand/70 focus:ring-4 focus:ring-brand/10 focus:outline-none"
        />
      </div>
      {target.banned ? null : (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Duration</legend>
          <div className="grid grid-cols-2 gap-2">
            {BAN_DURATIONS.map((option) => (
              <label
                key={option.value}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface-raised px-3 py-2.5 text-sm transition-colors hover:border-border-strong has-[:checked]:border-brand/60 has-[:checked]:bg-brand/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand/40"
              >
                <input
                  type="radio"
                  name="duration"
                  value={option.value}
                  checked={duration === option.value}
                  onChange={() => setDuration(option.value)}
                  className="accent-brand"
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <p aria-live="polite" className="min-h-5 text-sm text-danger">
        {error}
      </p>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onDone} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" variant={target.banned ? "primary" : "danger"} disabled={pending}>
          {pending ? <Spinner className="size-4" /> : null}
          {target.banned ? "Unban user" : "Ban user"}
        </Button>
      </div>
    </form>
  );
}
