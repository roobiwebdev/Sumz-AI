import { Check, Globe, Link2, Loader2, Lock, Rss } from "lucide-react";
import { LogoMark } from "@/components/ui/logo";
import { cn } from "@/lib/cn";

function Cite({ n }: { n: number }) {
  return <span className="ml-1 rounded bg-brand/15 px-1.5 py-px font-mono text-[10px] text-brand">S{n}</span>;
}

/**
 * SOURCE OF TRUTH KEYWORDS: ChatVisual, chat with citations mock, ask your library, S1 chips, RAG preview
 * WHAT:  A question to the library and an answer that cites saved summaries as [S1] chips.
 * WHERE: src/components/landing/sections/feature-bento.tsx.
 */
export function ChatVisual() {
  return (
    <div className="space-y-3 p-5 text-sm" aria-hidden>
      <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-surface-raised px-3.5 py-2.5">
        What do my saved pieces say about focus?
      </p>
      <p className="max-w-[92%] leading-relaxed text-muted">
        Several argue that deep focus beats long hours<Cite n={1} />, and that sleep locks in what you learned that day
        <Cite n={3} />.
      </p>
      <div className="flex flex-wrap gap-1.5 text-xs">
        {["S1 · The case for deep work", "S3 · Why sleep shapes memory"].map((source) => (
          <span key={source} className="rounded-lg border border-border px-2 py-1 text-subtle">
            {source}
          </span>
        ))}
      </div>
    </div>
  );
}

const IMPORT_ROWS = [
  { title: "How rivers carve canyons", state: "done" },
  { title: "A field guide to cloud types", state: "done" },
  { title: "The economics of tiny houses", state: "running" },
  { title: "What bees know about maps", state: "queued" },
] as const;

/**
 * SOURCE OF TRUTH KEYWORDS: ImportVisual, bulk import mock, RSS feed import, import progress, queued running done
 * WHAT:  An RSS import in progress: feed header, progress bar and items done, running and queued.
 * WHERE: src/components/landing/sections/feature-bento.tsx.
 */
export function ImportVisual() {
  return (
    <div className="p-5" aria-hidden>
      <div className="flex items-center gap-2 text-xs text-muted">
        <Rss className="size-3.5 text-brand" />
        <span className="truncate">blog.example/feed.xml</span>
        <span className="ml-auto font-mono">2 / 4</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-raised">
        <div className="h-full w-1/2 rounded-full bg-brand-gradient" />
      </div>
      <ul className="mt-3 space-y-1.5 text-[13px]">
        {IMPORT_ROWS.map((row) => (
          <li key={row.title} className="flex items-center gap-2 rounded-lg border border-border px-2.5 py-1.5">
            {row.state === "done" ? <Check className="size-3.5 shrink-0 text-success" /> : null}
            {row.state === "running" ? <Loader2 className="size-3.5 shrink-0 animate-spin text-brand" /> : null}
            {row.state === "queued" ? <span className="size-3.5 shrink-0 rounded-full border border-border-strong" /> : null}
            <span className={cn("min-w-0 flex-1 truncate", row.state === "queued" && "text-subtle")}>{row.title}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: ShareVisual, share page mock, public link, share summary, noindex
 * WHAT:  A public share link above the shared summary page it opens.
 * WHERE: src/components/landing/sections/feature-bento.tsx.
 */
export function ShareVisual() {
  return (
    <div className="p-5" aria-hidden>
      <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-raised px-3 py-2 text-xs">
        <Globe className="size-3.5 shrink-0 text-brand" />
        <span className="min-w-0 flex-1 truncate font-mono text-muted">sumz.roobi.dev/s/q7Xr2mN0aB4k</span>
        <span className="rounded-md bg-brand-gradient px-2 py-0.5 font-semibold text-on-brand">Copy</span>
      </div>
      <div className="mt-3 rounded-xl border border-border p-3.5">
        <p className="font-display text-sm font-bold">The quiet comeback of night trains</p>
        <p className="text-[11px] text-subtle">longreads.example</p>
        <div className="mt-2.5 space-y-1.5">
          <div className="h-2 w-full rounded-full bg-surface-raised" />
          <div className="h-2 w-11/12 rounded-full bg-surface-raised" />
          <div className="h-2 w-3/4 rounded-full bg-surface-raised" />
        </div>
      </div>
    </div>
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: ExtensionVisual, side panel mock, browser extension preview, Alt+Shift+S
 * WHAT:  A sliver of an article with the Sumz side panel open beside it.
 * WHERE: src/components/landing/sections/feature-bento.tsx.
 */
export function ExtensionVisual() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_9.5rem] gap-3 p-5" aria-hidden>
      <div className="space-y-2 pt-1">
        <div className="h-3 w-4/5 rounded-full bg-foreground/70" />
        {[100, 92, 96, 70, 88, 60].map((width) => (
          <div key={width} className="h-2 rounded-full bg-surface-raised" style={{ width: `${width}%` }} />
        ))}
      </div>
      <div className="rounded-xl border border-border bg-surface-raised p-2.5">
        <div className="flex items-center gap-1.5">
          <LogoMark className="size-5 rounded-md [&_svg]:size-3" />
          <span className="font-display text-xs font-bold">Sumz</span>
        </div>
        <p className="mt-2 font-mono text-[9px] tracking-wider text-brand uppercase">Main point</p>
        <div className="mt-1 space-y-1">
          <div className="h-1.5 rounded-full bg-border-strong" />
          <div className="h-1.5 w-4/5 rounded-full bg-border-strong" />
        </div>
        <p className="mt-2 font-mono text-[9px] tracking-wider text-brand uppercase">Key facts</p>
        <div className="mt-1 h-1.5 w-11/12 rounded-full bg-border-strong" />
      </div>
    </div>
  );
}

const DELIVERIES = [
  { event: "summary.created", status: "200", ms: "142 ms" },
  { event: "import.completed", status: "200", ms: "96 ms" },
  { event: "summary.deleted", status: "200", ms: "88 ms" },
] as const;

/**
 * SOURCE OF TRUTH KEYWORDS: ApiVisual, webhook deliveries mock, signed webhooks, summary.created, API request
 * WHAT:  An API call that creates a summary next to the signed webhook deliveries it triggers.
 * WHERE: src/components/landing/sections/feature-bento.tsx.
 */
export function ApiVisual() {
  return (
    <div className="grid grid-cols-1 gap-3 p-5 font-mono text-[12px] sm:grid-cols-2" aria-hidden>
      <div className="min-w-0 rounded-xl border border-border bg-surface-raised p-3.5">
        <p>
          <span className="text-brand">POST</span> /api/v1/summaries
        </p>
        <p className="mt-1 truncate text-subtle">Idempotency-Key: 6f1c2a52…</p>
        <p className="mt-3 text-success">201 Created</p>
        <p className="truncate text-muted">{`{ "object": "summary", ... }`}</p>
      </div>
      <ul className="min-w-0 space-y-1.5">
        {DELIVERIES.map((delivery) => (
          <li key={delivery.event} className="flex items-center gap-2 rounded-lg border border-border px-2.5 py-2">
            <Lock className="size-3 shrink-0 text-subtle" />
            <span className="min-w-0 flex-1 truncate">{delivery.event}</span>
            <span className="text-success">{delivery.status}</span>
            <span className="hidden text-subtle sm:inline">{delivery.ms}</span>
          </li>
        ))}
        <li className="flex items-center gap-2 px-2.5 text-[11px] text-subtle">
          <Link2 className="size-3" /> Sumz-Signature: t=…, v1=…
        </li>
      </ul>
    </div>
  );
}
