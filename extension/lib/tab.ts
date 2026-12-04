import { z } from "zod";

export type TabInfo = { id: number; url: string | null; title: string | null };

const extractedPageSchema = z.object({ url: z.string(), title: z.string(), text: z.string().nullable() });
export type ExtractedPage = z.infer<typeof extractedPageSchema>;

/**
 * SOURCE OF TRUTH KEYWORDS: currentTab, getTab, readPage, executeScript, activeTab, Readability injection, page text
 * WHAT:  Reads the active tab and injects the Readability extractor (entrypoints/extract.ts) into it.
 * WHY:   With only activeTab, the URL and title are visible and injection is allowed only after the user
 *        invoked Sumz on that tab, so every function here returns null instead of throwing when access is missing.
 * WHERE: extension/components/use-current-tab.ts, extension/components/use-summarizer.ts.
 */
export async function currentTab(): Promise<TabInfo | null> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  return tab?.id === undefined ? null : { id: tab.id, url: tab.url ?? null, title: tab.title ?? null };
}

export async function getTab(tabId: number): Promise<TabInfo | null> {
  try {
    const tab = await browser.tabs.get(tabId);
    return { id: tabId, url: tab.url ?? null, title: tab.title ?? null };
  } catch {
    return null;
  }
}

export async function readPage(tabId: number): Promise<ExtractedPage | null> {
  try {
    const [injection] = await browser.scripting.executeScript({ target: { tabId }, files: ["/extract.js"] });
    const parsed = extractedPageSchema.safeParse(injection?.result);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function isWebUrl(url: string | null): url is string {
  return url !== null && /^https?:\/\//i.test(url);
}
