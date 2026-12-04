import { cn } from "@/lib/cn";

export type HttpMethod = "GET" | "POST" | "DELETE";

/**
 * SOURCE OF TRUTH KEYWORDS: DocSection, DocBlock, DocColumns, docs prose, two column docs, sticky code column
 * WHAT:  Layout blocks for the API docs: a section (h2) or block (h3) whose prose sits on the left and whose code
 *        samples stick on the right on wide screens, stacking on phones.
 * WHY:   Stripe-style reading: the sample for what you're reading stays in view while you scroll its text.
 * WHERE: src/components/docs/api-*.tsx.
 */
export function DocSection({
  id,
  eyebrow,
  title,
  aside,
  footer,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  aside?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-32 border-t border-border py-14 first:border-t-0 first:pt-2 lg:scroll-mt-24">
      <DocColumns aside={aside}>
        <p className="font-mono text-[11px] tracking-wider text-brand uppercase">{eyebrow}</p>
        <h2 id={`${id}-heading`} className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl">
          <a href={`#${id}`} className="transition-colors hover:text-brand">
            {title}
          </a>
        </h2>
        <Prose>{children}</Prose>
      </DocColumns>
      {footer ? <div className="mt-8">{footer}</div> : null}
    </section>
  );
}

export function DocBlock({ id, title, aside, children }: { id: string; title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div id={id} className="scroll-mt-32 pt-12 lg:scroll-mt-24">
      <DocColumns aside={aside}>
        <h3 className="font-display text-xl font-bold tracking-tight">
          <a href={`#${id}`} className="transition-colors hover:text-brand">
            {title}
          </a>
        </h3>
        <Prose>{children}</Prose>
      </DocColumns>
    </div>
  );
}

export function DocColumns({ aside, children }: { aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={cn("grid grid-cols-1 gap-8", aside ? "xl:grid-cols-2 xl:gap-12" : "max-w-3xl")}>
      <div className="min-w-0">{children}</div>
      {aside ? <div className="min-w-0 space-y-4 xl:sticky xl:top-24 xl:self-start">{aside}</div> : null}
    </div>
  );
}

function Prose({ children }: { children: React.ReactNode }) {
  return <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-muted [&_strong]:font-semibold [&_strong]:text-foreground">{children}</div>;
}

export function C({ children }: { children: React.ReactNode }) {
  return <code className="rounded-md border border-border bg-surface-raised px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">{children}</code>;
}

const METHOD_STYLES: Record<HttpMethod, string> = {
  GET: "bg-success/12 text-success ring-success/25",
  POST: "bg-brand/12 text-brand ring-brand/25",
  DELETE: "bg-danger/12 text-danger ring-danger/25",
};

/**
 * SOURCE OF TRUTH KEYWORDS: Method, HTTP method badge, GET POST DELETE, verb pill
 * WHAT:  A monospace pill for an HTTP method, coloured by verb.
 * WHERE: Endpoint headers and the endpoint index on /docs/api.
 */
export function Method({ method, className }: { method: HttpMethod; className?: string }) {
  return (
    <span className={cn("inline-flex w-14 shrink-0 justify-center rounded-md py-0.5 font-mono text-[10.5px] font-bold tracking-wide ring-1 ring-inset", METHOD_STYLES[method], className)}>
      {method}
    </span>
  );
}

export type Param = { name: string; type: string; required?: boolean; description: React.ReactNode };

export function ParamTable({ title, params }: { title: string; params: Param[] }) {
  return (
    <div>
      <p className="border-b border-border pb-2 font-mono text-[11px] tracking-wider text-subtle uppercase">{title} parameters</p>
      <dl className="divide-y divide-border">
        {params.map((param) => (
          <div key={param.name} className="py-3.5">
            <dt className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <code className="font-mono text-sm font-semibold text-foreground">{param.name}</code>
              <span className="font-mono text-xs text-subtle">{param.type}</span>
              {param.required ? <span className="font-mono text-[11px] text-brand">required</span> : <span className="font-mono text-[11px] text-subtle">optional</span>}
            </dt>
            <dd className="mt-1 text-sm text-muted">{param.description}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Callout({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-brand/30 bg-brand/[0.07] px-4 py-3 text-sm text-foreground/90">{children}</div>;
}

/**
 * SOURCE OF TRUTH KEYWORDS: Steps, numbered steps, how-to list, verification steps
 * WHAT:  A numbered list with ember step markers joined by a hairline.
 * WHERE: The webhook signature guide on /docs/api.
 */
export function Steps({ steps }: { steps: { title: string; body: React.ReactNode }[] }) {
  return (
    <ol className="relative space-y-5 before:absolute before:top-2 before:bottom-2 before:left-[13px] before:w-px before:bg-border">
      {steps.map((step, index) => (
        <li key={step.title} className="relative flex gap-4">
          <span className="relative z-10 inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-brand/40 bg-background font-mono text-xs font-semibold text-brand">
            {index + 1}
          </span>
          <div className="min-w-0 pt-0.5">
            <p className="font-medium text-foreground">{step.title}</p>
            <div className="mt-1 text-sm text-muted">{step.body}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}
