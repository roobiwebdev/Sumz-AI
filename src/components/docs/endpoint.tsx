import { CodeTabs, type CodeSample } from "./code";
import { DocColumns, Method, ParamTable, type HttpMethod, type Param } from "./prose";

/**
 * SOURCE OF TRUTH KEYWORDS: EndpointDoc, endpoint reference, request example, response example, method and path, endpoint card
 * WHAT:  One endpoint's reference: title, a method + path bar, description and parameter tables on the left,
 *        the request samples and the sample response sticking on the right on wide screens.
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
  method: HttpMethod;
  path: string;
  title: string;
  description: React.ReactNode;
  params?: { title: string; items: Param[] }[];
  samples: CodeSample[];
  response: unknown;
  responseStatus: string;
}) {
  return (
    <article id={id} aria-labelledby={`${id}-title`} className="scroll-mt-32 border-t border-border pt-12 lg:scroll-mt-24">
      <DocColumns
        aside={
          <>
            <CodeTabs samples={samples} title="Request" />
            <CodeTabs title={`Response · ${responseStatus}`} samples={[{ label: "Response", language: "json", code: JSON.stringify(response, null, 2) }]} bodyClassName="max-h-96" />
          </>
        }
      >
        <h3 id={`${id}-title`} className="font-display text-xl font-bold tracking-tight sm:text-2xl">
          <a href={`#${id}`} className="transition-colors hover:text-brand">
            {title}
          </a>
        </h3>
        <p className="mt-3 flex min-w-0 items-center gap-2.5 rounded-xl border border-border bg-surface px-3 py-2">
          <Method method={method} />
          <code className="min-w-0 truncate font-mono text-sm text-foreground">{path}</code>
        </p>
        <div className="mt-5 space-y-6 text-[15px] leading-relaxed text-muted">
          <div>{description}</div>
          {params.map((group) => (
            <ParamTable key={group.title} title={group.title} params={group.items} />
          ))}
        </div>
      </DocColumns>
    </article>
  );
}
