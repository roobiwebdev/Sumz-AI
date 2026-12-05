import { Check } from "lucide-react";
import { CodeTabs } from "@/components/docs/code";
import { apiExamples } from "@/components/docs/examples";
import { ButtonLink } from "@/components/ui/button";
import { CopyPromptButton } from "@/components/ui/copy-prompt-button";
import { Reveal } from "../reveal";

/**
 * SOURCE OF TRUTH KEYWORDS: Developers section, API teaser, curl example, POST /api/v1/summaries, webhooks, OpenAPI
 * WHAT:  The landing's developer pitch: what the public API offers and the real quickstart request.
 * WHY:   The code sample comes from apiExamples(), the same source as the /docs pages, so it never drifts.
 * WHERE: src/app/page.tsx.
 */
export function Developers({ baseUrl, requestsPerMinute, signedIn }: { baseUrl: string; requestsPerMinute: number; signedIn: boolean }) {
  const points = [
    "Bearer API keys you create and revoke yourself",
    "Idempotency-Key on POST, so retries never double-summarize",
    `${requestsPerMinute} requests a minute per key, with rate-limit headers`,
    "Signed webhooks for summary.created, summary.deleted and import.completed",
  ];
  return (
    <section id="developers" className="scroll-mt-24 px-4 py-24 sm:py-32">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <Reveal className="min-w-0">
          <p className="font-mono text-[11px] tracking-wider text-brand uppercase">Developers</p>
          <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-balance">
            Summaries as <span className="text-gradient-brand">an API</span>
          </h2>
          <p className="mt-4 text-muted">
            The same summarizer behind the app, over REST. Send a link, get labelled sentences back as JSON — or copy one prompt and let your AI agent wire it up.
          </p>
          <ul className="mt-6 space-y-2.5 text-sm">
            {points.map((point) => (
              <li key={point} className="flex gap-2.5">
                <Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                <span className="text-foreground/90">{point}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <CopyPromptButton baseUrl={baseUrl} />
            <ButtonLink href="/docs" variant="outline">
              Read the API docs
            </ButtonLink>
            <ButtonLink href={signedIn ? "/app/developers" : "/sign-up"} variant="ghost">
              {signedIn ? "Create an API key" : "Sign up for a key"}
            </ButtonLink>
          </div>
        </Reveal>
        <Reveal delay={0.1} className="min-w-0">
          <CodeTabs title="Create a summary" samples={apiExamples(baseUrl).quickstart} />
        </Reveal>
      </div>
    </section>
  );
}
