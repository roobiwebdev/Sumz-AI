import { CodeTabs, type CodeSample } from "./code";
import { Method, ParamTable, type Param } from "./prose";

/**
 * SOURCE OF TRUTH KEYWORDS: EndpointDoc, endpoint reference, request example, response example, two column docs
 * WHAT:  One endpoint's reference: method + path, description, parameter tables, request samples and the
 *        sample response, side by side on wide screens.
 * WHERE: src/components/docs/api-endpoints.tsx.
 */
export function EndpointDoc({
  id,
  method,
  path,
  title,
  description,
  params = [],
  samples,
  response,
  responseStatus,
}: {
  id: string;
  method: "GET" | "POST" | "DELETE";
  path: string;
  title: string;
  description: React.ReactNode;
  params?: { title: string; items: Param[] }[];
  samples: CodeSample[];
  response: unknown;
  responseStatus: string;
}) {
  return (
    <article id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 border-t border-border/70 pt-10 first:border-t-0 first:pt-2">
      <h3 id={`${id}-title`} className="font-display text-xl font-bold tracking-tight text-foreground">
        <a href={`#${id}`} className="hover:text-brand">
          {title}
        </a>
      </h3>
      <p className="mt-2 flex min-w-0 items-center gap-2">
        <Method method={method} />
        <code className="min-w-0 truncate font-mono text-sm text-foreground">{path}</code>
      </p>
      <div className="mt-5 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="min-w-0 space-y-5 text-[15px] leading-relaxed text-muted">
          <div>{description}</div>
          {params.map((group) => (
            <ParamTable key={group.title} title={group.title} params={group.items} />
          ))}
        </div>
        <div className="min-w-0 space-y-4">
          <CodeTabs samples={samples} title="Request" />
          <CodeTabs title={`Response · ${responseStatus}`} samples={[{ label: "Response", language: "json", code: JSON.stringify(response, null, 2) }]} />
        </div>
      </div>
    </article>
  );
}
