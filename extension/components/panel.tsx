import { useCallback } from "react";
import { Header } from "./header";
import { LoadingCard } from "./loading-card";
import { ErrorCard, QuotaCard } from "./notice-cards";
import { RecentList } from "./recent-list";
import { ResultCard } from "./result-card";
import { TabCard } from "./tab-card";
import { useAccount } from "./use-account";
import { useCurrentTab } from "./use-current-tab";
import { usePendingRun } from "./use-pending-run";
import { useSummarizer } from "./use-summarizer";

/**
 * SOURCE OF TRUTH KEYWORDS: Panel, signed-in panel, idle, loading, result, error, quota, recent summaries
 * WHAT:  The signed-in side panel: header with usage, the current view (idle, loading, result, error or
 *        quota reached) and the five latest summaries.
 * WHERE: extension/components/app.tsx.
 */
export function Panel({ apiKey }: { apiKey: string }) {
  const account = useAccount(apiKey);
  const tab = useCurrentTab();
  const { view, summarize, show, reset } = useSummarizer(apiKey, account.afterSummary);
  const summarizeCurrent = useCallback(() => {
    if (tab) void summarize(tab.id);
  }, [tab, summarize]);
  usePendingRun(summarize);

  const busy = view.kind === "loading";
  return (
    <div className="flex min-h-dvh flex-col">
      <Header apiKey={apiKey} profile={account.profile} />
      <main className="flex-1 space-y-4 px-4 py-4" aria-live="polite" aria-busy={busy}>
        {view.kind === "idle" ? <TabCard tab={tab} onSummarize={summarizeCurrent} /> : null}
        {view.kind === "loading" ? <LoadingCard step={view.step} title={view.title} /> : null}
        {view.kind === "result" ? <ResultCard summary={view.summary} source={view.source} onBack={reset} /> : null}
        {view.kind === "quota" ? <QuotaCard message={view.message} usage={account.profile?.usage ?? null} onBack={reset} /> : null}
        {view.kind === "error" ? <ErrorCard title={view.title} message={view.message} onRetry={summarizeCurrent} onBack={reset} /> : null}
        <RecentList summaries={account.recent} loaded={account.recentLoaded} onOpen={show} disabled={busy} />
      </main>
    </div>
  );
}
