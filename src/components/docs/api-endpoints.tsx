import type { CodeSample } from "./code";
import { EndpointDoc } from "./endpoint";
import { apiExamples, SAMPLE_DELETED, SAMPLE_LIST, SAMPLE_ME, SAMPLE_SUMMARY } from "./examples";
import { C, DocSection, Method, type HttpMethod, type Param } from "./prose";

type EndpointSpec = {
  id: string;
  method: HttpMethod;
  path: string;
  title: string;
  description: React.ReactNode;
  params?: { title: string; items: Param[] }[];
  samples: CodeSample[];
  response: unknown;
  responseStatus: string;
};

const SUMMARY_ID_PARAM = { title: "Path", items: [{ name: "id", type: "uuid", required: true, description: "The summary id." }] };

function endpointSpecs(baseUrl: string, maxPageSize: number): EndpointSpec[] {
  const examples = apiExamples(baseUrl);
  return [
    {
      id: "create-summary",
      method: "POST",
      path: "/v1/summaries",
      title: "Create a summary",
      description: (
        <p>
          Fetches the page, summarizes it and saves it to your library. Takes a few seconds. Counts against the daily quota and emits{" "}
          <C>summary.created</C>. Send an <C>Idempotency-Key</C> to retry safely.
        </p>
      ),
      params: [{ title: "Body", items: [{ name: "url", type: "string", required: true, description: "An http(s) link to a public article. Max 2048 characters." }] }],
      samples: examples.create,
      response: SAMPLE_SUMMARY,
      responseStatus: "201",
    },
    {
      id: "list-summaries",
      method: "GET",
      path: "/v1/summaries",
      title: "List summaries",
      description: <p>Returns your summaries newest first, from every channel (web, API, extension, import).</p>,
      params: [
        {
          title: "Query",
          items: [
            { name: "limit", type: "integer", description: `Page size, 1 to ${maxPageSize}. Default 20.` },
            { name: "cursor", type: "string", description: "The next_cursor from the previous page." },
          ],
        },
      ],
      samples: examples.list,
      response: SAMPLE_LIST,
      responseStatus: "200",
    },
    {
      id: "retrieve-summary",
      method: "GET",
      path: "/v1/summaries/:id",
      title: "Retrieve a summary",
      description: <p>Returns one summary. Unknown ids and other accounts&apos; summaries both return 404.</p>,
      params: [SUMMARY_ID_PARAM],
      samples: examples.retrieve,
      response: SAMPLE_SUMMARY,
      responseStatus: "200",
    },
    {
      id: "delete-summary",
      method: "DELETE",
      path: "/v1/summaries/:id",
      title: "Delete a summary",
      description: (
        <p>
          Permanently deletes a summary and emits <C>summary.deleted</C>. Deleting doesn&apos;t give quota back.
        </p>
      ),
      params: [SUMMARY_ID_PARAM],
      samples: examples.remove,
      response: SAMPLE_DELETED,
      responseStatus: "200",
    },
    {
      id: "me",
      method: "GET",
      path: "/v1/me",
      title: "Retrieve your account",
      description: <p>Who the key belongs to, today&apos;s summary usage and your per-minute request limit. Handy before a batch job.</p>,
      samples: examples.me,
      response: SAMPLE_ME,
      responseStatus: "200",
    },
  ];
}

/**
 * SOURCE OF TRUTH KEYWORDS: ApiEndpoints, endpoint reference docs, summaries endpoints, me endpoint, endpoint index
 * WHAT:  The reference for every /v1 endpoint: an index card linking to each one, then each endpoint with its
 *        parameters, cURL + JavaScript samples and sample response.
 * WHERE: src/app/docs/api/page.tsx.
 */
export function ApiEndpoints({ baseUrl, maxPageSize }: { baseUrl: string; maxPageSize: number }) {
  const specs = endpointSpecs(baseUrl, maxPageSize);
  return (
    <DocSection
      id="summaries"
      eyebrow="Reference"
      title="Summaries"
      aside={<EndpointIndex specs={specs} />}
      footer={specs.map((spec) => (
        <EndpointDoc key={spec.id} {...spec} />
      ))}
    >
      <p>
        A summary is three labelled sentences about one article. <C>content</C> holds them one per line; <C>sections</C> gives each with
        its label (Main point, Key facts, Why it matters).
      </p>
      <p>Every summary you create through the API also lands in your library and fires your webhooks.</p>
    </DocSection>
  );
}

function EndpointIndex({ specs }: { specs: EndpointSpec[] }) {
  return (
    <nav aria-label="Endpoints" className="rounded-2xl card-surface">
      <p className="border-b border-border px-4 py-3 font-mono text-[11px] tracking-wider text-subtle uppercase">Endpoints</p>
      <ul className="p-2">
        {specs.map((spec) => (
          <li key={spec.id}>
            <a href={`#${spec.id}`} className="flex min-w-0 items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-surface-raised">
              <Method method={spec.method} />
              <code className="min-w-0 truncate font-mono text-[13px] text-foreground">{spec.path}</code>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
