import { Suspense } from "react";
import { LibraryStatsRow, LibraryStatsSkeleton } from "@/components/app/library-stats";
import { Summarizer } from "@/components/app/summarizer";
import { PageHeader } from "@/components/ui/page-header";
import { integrations } from "@/server/env";
import { requireUser } from "@/server/session";
import { listSummaries, usageToday } from "@/server/summaries";

export default async function AppPage({ searchParams }: PageProps<"/app">) {
  const user = await requireUser();
  const { summarize } = await searchParams;
  const [items, usage] = await Promise.all([listSummaries(user.id), usageToday(user.id)]);
  const firstName = user.name.split(" ")[0] ?? user.name;
  return (
    <div className="space-y-8">
      <PageHeader
        title="Library"
        description={
          <>
            Hi {firstName}, <span className="font-medium text-foreground">what are we reading?</span> Paste a link and get the gist in three
            sentences.
          </>
        }
      />
      <Suspense fallback={<LibraryStatsSkeleton />}>
        <LibraryStatsRow userId={user.id} usage={usage} />
      </Suspense>
      <Summarizer
        initialItems={items}
        usage={usage}
        configured={integrations.summarizer}
        autoSummarizeUrl={typeof summarize === "string" && summarize.trim() ? summarize.trim() : null}
      />
    </div>
  );
}
