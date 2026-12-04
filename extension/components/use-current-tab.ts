import { useEffect, useState } from "react";
import { currentTab, type TabInfo } from "../lib/tab";

/**
 * SOURCE OF TRUTH KEYWORDS: useCurrentTab, active tab, tab switch, tab title, tab url
 * WHAT:  The active tab of this window, refreshed when the user switches tabs or the page changes.
 * WHERE: extension/components/panel.tsx.
 */
export function useCurrentTab(): TabInfo | null {
  const [tab, setTab] = useState<TabInfo | null>(null);
  useEffect(() => {
    const refresh = () => void currentTab().then(setTab);
    refresh();
    browser.tabs.onActivated.addListener(refresh);
    browser.tabs.onUpdated.addListener(refresh);
    window.addEventListener("focus", refresh);
    return () => {
      browser.tabs.onActivated.removeListener(refresh);
      browser.tabs.onUpdated.removeListener(refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  return tab;
}
