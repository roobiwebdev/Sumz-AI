import { Check, Link2, Lock, Mail, ShieldCheck, Trash2 } from "lucide-react";
import { clamp, easeInOut, easeOutBack, envelope, span } from "@/components/landing/film/ease";

const ROWS = ["Why sleep shapes what you remember", "Postgres at scale: ten years of lessons", "The quiet comeback of night trains"];

/**
 * SOURCE OF TRUTH KEYWORDS: PrivateScene, private by default, only you, delete for good, Google or email sign-in
 * WHAT:  A private library: sign-in method chips, locked rows, and a row deleted for good.
 * WHY:   Privacy is a feature; the scene shows ownership and deletion instead of claiming it.
 * WHERE: src/components/landing/sections/*.
 */
export function PrivateScene({ t }: { t: number }) {
  const google = Math.floor(t / 3000) % 2 === 0;
  const swap = envelope(t % 3000, 0, 250, 2750, 3000);
  const remove = easeInOut(span(t, 3900, 4500));
  const restore = easeOutBack(span(t, 5400, 5900));
  const gone = remove * (1 - restore);
  const trashHot = envelope(t, 3500, 3700, 3900, 4100);
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6">
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-3 py-1 text-xs font-semibold text-success">
          <ShieldCheck className="size-3.5" />
          Only you can see these
        </span>
        <span
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted"
          style={{ opacity: 0.4 + swap * 0.6 }}
        >
          {google ? <span className="font-bold text-foreground">G</span> : <Mail className="size-3.5" />}
          {google ? "Google" : "Email"}
        </span>
      </div>
      <div className="w-full max-w-sm space-y-1.5">
        {ROWS.map((r, n) => {
          const last = n === ROWS.length - 1;
          return (
            <div
              key={r}
              className="flex h-10 items-center gap-2.5 rounded-xl border border-border bg-surface px-3 text-[13px]"
              style={last ? { opacity: 1 - gone, transform: `translateX(${gone * 60}px)` } : undefined}
            >
              <Link2 className="size-3.5 shrink-0 text-brand" />
              <span className="min-w-0 flex-1 truncate">{r}</span>
              <Lock className="size-3 shrink-0 text-subtle" />
              {last ? (
                <Trash2
                  className="size-3.5 shrink-0"
                  style={{
                    color: trashHot > 0.1 ? "var(--color-danger)" : "var(--color-subtle)",
                    transform: `scale(${1 + trashHot * 0.25})`,
                  }}
                />
              ) : null}
            </div>
          );
        })}
      </div>
      <p className="h-4 text-xs text-subtle" style={{ opacity: clamp(gone * 1.5) }}>
        <Check className="mr-1 inline size-3.5 text-success" />
        Deleted for good
      </p>
    </div>
  );
}
