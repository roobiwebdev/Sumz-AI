import { useCallback, useState } from "react";
import { SumzApiError, sumzApi } from "../lib/api";
import type { ExtensionSummary, ExtensionUsage } from "../lib/contract";
import { apiKeyItem } from "../lib/storage";
import { getTab, isWebUrl, readPage } from "../lib/tab";

export type LoadingStep = "reading" | "summarizing";
export type SummarySource = "page" | "server" | "library";

export type View =
  | { kind: "idle" }
  | { kind: "loading"; step: LoadingStep; title: string | null }
  | { kind: "result"; summary: ExtensionSummary; source: SummarySource }
  | { kind: "quota"; message: string }
  | { kind: "error"; title: string; message: string };

class PanelError extends Error {
  constructor(
    readonly title: string,
    message: string,
  ) {
    super(message);
  }
}

/**
 * SOURCE OF TRUTH KEYWORDS: useSummarizer, summarize tab, Readability fallback, URL-only fallback, loading steps, quota reached
 * WHAT:  The panel's main flow: read the tab with Readability, send {url, title, text} to Sumz (or the URL
 *        alone when the page can't be read), and turn the outcome into one of the panel views.
 * WHY:   Reading the live DOM works on paywalled and signed-in pages the server can't fetch; the URL fallback
 *        still works on pages where injection is blocked.
 * WHERE: extension/components/panel.tsx.
 */
export function useSummarizer(key: string, onSaved: (usage: ExtensionUsage) => void) {
  const [view, setView] = useState<View>({ kind: "idle" });

  const summarize = useCallback(
    async (tabId: number) => {
      try {
        const tab = await getTab(tabId);
        setView({ kind: "loading", step: "reading", title: tab?.title ?? null });
        const page = await readPage(tabId);
        const url = page?.url ?? tab?.url ?? null;
        if (!isWebUrl(url)) throw unreadableTab(url);
        setView({ kind: "loading", step: "summarizing", title: page?.title ?? tab?.title ?? null });
        const text = page?.text ?? undefined;
        const response = await sumzApi.summarize(key, { url, title: page?.title ?? tab?.title ?? undefined, text });
        setView({ kind: "result", summary: response.summary, source: text ? "page" : "server" });
        onSaved(response.usage);
      } catch (error) {
        setView(await toView(error));
      }
    },
    [key, onSaved],
  );

  const show = useCallback((summary: ExtensionSummary) => setView({ kind: "result", summary, source: "library" }), []);
  const reset = useCallback(() => setView({ kind: "idle" }), []);
  return { view, summarize, show, reset };
}

function unreadableTab(url: string | null): PanelError {
  if (url === null) {
    return new PanelError("Sumz can't see this tab yet", "Click the Sumz icon in the toolbar or press Alt+Shift+S while you're on the page, then try again.");
  }
  return new PanelError("This page can't be summarized", "Sumz works on web articles. Browser pages, local files and the extension store are off limits.");
}

async function toView(error: unknown): Promise<View> {
  if (error instanceof PanelError) return { kind: "error", title: error.title, message: error.message };
  if (!(error instanceof SumzApiError)) return { kind: "error", title: "Something went wrong", message: "Try again in a moment." };
  if (error.code === "quota_exceeded") return { kind: "quota", message: error.message };
  if (error.code === "unauthorized") await apiKeyItem.removeValue();
  return { kind: "error", title: ERROR_TITLES[error.code] ?? "We couldn't summarize this page", message: error.message };
}

const ERROR_TITLES: Partial<Record<SumzApiError["code"], string>> = {
  network_error: "You're offline",
  rate_limited: "Slow down a little",
  ai_busy: "Sumz is busy",
  ai_unavailable: "Sumz is unavailable",
  not_configured: "Sumz isn't set up",
  no_text: "No article found",
  fetch_failed: "Couldn't open that page",
};
