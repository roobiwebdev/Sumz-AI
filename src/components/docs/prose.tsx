import { cn } from "@/lib/cn";

/**
 * SOURCE OF TRUTH KEYWORDS: DocSection, docs prose, Method badge, ParamTable, InlineCode, docs typography
 * WHAT:  Typography building blocks for the API docs: anchored sections, inline code, HTTP method badges
 *        and parameter tables.
 * WHERE: /docs/api content components.
 */
export function DocSection({ id, eyebrow, title, children }: { id: string; eyebrow?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-24 border-t border-border/70 py-12 first:border-t-0 first:pt-0">
      {eyebrow ? <p className="text-xs font-semibold tracking-[0.14em] text-brand uppercase">{eyebrow}</p> : null}
      <h2 id={`${id}-heading`} className="mt-1.5 font-display text-2xl font-bold tracking-tight sm:text-[28px]">
        <a href={`#${id}`} className="hover:text-brand">
          {title}
        </a>
      </h2>
      <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-muted [&_strong]:text-foreground">{children}</div>
    </section>
  );
}

export function SubHeading({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <h3 id={id} className="scroll-mt-24 pt-4 font-display text-lg font-bold tracking-tight text-foreground">
      {children}
    </h3>
  );
}

export function C({ children }: { children: React.ReactNode }) {
  return <code className="rounded-md border border-border bg-surface-raised px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">{children}</code>;
}

const METHOD_STYLES: Record<string, string> = {
  GET: "border-accent/40 bg-accent/10 text-accent-soft",
  POST: "border-success/40 bg-success/10 text-success",
  DELETE: "border-danger/40 bg-danger/10 text-danger",
};

export function Method({ method }: { method: "GET" | "POST" | "DELETE" }) {
  return <span className={cn("inline-flex rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-bold tracking-wide", METHOD_STYLES[method])}>{method}</span>;
}

export type Param = { name: string; type: string; required?: boolean; description: React.ReactNode };

export function ParamTable({ title, params }: { title: string; params: Param[] }) {
  return (
    <div>
      <p className="text-xs font-semibold tracking-wider text-subtle uppercase">{title}</p>
      <dl className="mt-2 divide-y divide-border rounded-2xl border border-border">
        {params.map((param) => (
          <div key={param.name} className="px-4 py-3">
            <dt className="flex flex-wrap items-center gap-2">
              <code className="font-mono text-sm text-foreground">{param.name}</code>
              <span className="font-mono text-xs text-subtle">{param.type}</span>
              {param.required ? <span className="text-xs font-medium text-brand">required</span> : <span className="text-xs text-subtle">optional</span>}
            </dt>
            <dd className="mt-1 text-sm text-muted">{param.description}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Callout({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-brand/30 bg-brand/[0.06] px-4 py-3 text-sm text-foreground/90">{children}</div>;
}
