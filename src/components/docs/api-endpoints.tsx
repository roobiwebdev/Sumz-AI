import { EndpointDoc } from "./endpoint";
import { apiExamples, SAMPLE_DELETED, SAMPLE_LIST, SAMPLE_ME, SAMPLE_SUMMARY } from "./examples";
import { C, DocSection } from "./prose";

/**
 * SOURCE OF TRUTH KEYWORDS: ApiEndpoints, endpoint reference docs, summaries endpoints, me endpoint
 * WHAT:  The reference for every /v1 endpoint with parameters, cURL + JavaScript samples and sample responses.
 * WHERE: src/app/docs/api/page.tsx.
 */
export function ApiEndpoints({ baseUrl, maxPageSize }: { baseUrl: string; maxPageSize: number }) {
  const examples = apiExamples(baseUrl);
  return (
    <DocSection id="summaries" eyebrow="Reference" title="Summaries">
      <p>
        A summary is three labelled sentences about one article. <C>content</C> holds them one per line; <C>sections</C> gives each with
        its label (Main point, Key facts, Why it matters).
      </p>
      <div className="space-y-10 pt-4">
        <EndpointDoc
          id="create-summary"
          method="POST"
          path="/v1/summaries"
          title="Create a summary"
          description={
            <p>
              Fetches the page, summarizes it and saves it to your library. Takes a few seconds. Counts against the daily quota and emits{" "}
              <C>summary.created</C>. Send an <C>Idempotency-Key</C> to retry safely.
            </p>
          }
          params={[{ title: "Body", items: [{ name: "url", type: "string", required: true, description: "An http(s) link to a public article. Max 2048 characters." }] }]}
          samples={examples.create}
          response={SAMPLE_SUMMARY}
          responseStatus="201"
        />
        <EndpointDoc
          id="list-summaries"
          method="GET"
          path="/v1/summaries"
          title="List summaries"
          description={<p>Returns your summaries newest first, from every channel (web, API, extension, import).</p>}
          params={[
            {
              title: "Query",
              items: [
                { name: "limit", type: "integer", description: `Page size, 1 to ${maxPageSize}. Default 20.` },
                { name: "cursor", type: "string", description: "The next_cursor from the previous page." },
              ],
            },
          ]}
          samples={examples.list}
          response={SAMPLE_LIST}
          responseStatus="200"
        />
        <EndpointDoc
          id="retrieve-summary"
          method="GET"
          path="/v1/summaries/:id"
          title="Retrieve a summary"
          description={<p>Returns one summary. Unknown ids and other accounts&apos; summaries both return 404.</p>}
          params={[{ title: "Path", items: [{ name: "id", type: "uuid", required: true, description: "The summary id." }] }]}
          samples={examples.retrieve}
          response={SAMPLE_SUMMARY}
          responseStatus="200"
        />
        <EndpointDoc
          id="delete-summary"
          method="DELETE"
          path="/v1/summaries/:id"
          title="Delete a summary"
          description={
            <p>
              Permanently deletes a summary and emits <C>summary.deleted</C>. Deleting doesn&apos;t give quota back.
            </p>
          }
          params={[{ title: "Path", items: [{ name: "id", type: "uuid", required: true, description: "The summary id." }] }]}
          samples={examples.remove}
          response={SAMPLE_DELETED}
          responseStatus="200"
        />
        <EndpointDoc
          id="me"
          method="GET"
          path="/v1/me"
          title="Retrieve your account"
          description={<p>Who the key belongs to, today&apos;s summary usage and your per-minute request limit. Handy before a batch job.</p>}
          samples={examples.me}
          response={SAMPLE_ME}
          responseStatus="200"
        />
      </div>
    </DocSection>
  );
}
