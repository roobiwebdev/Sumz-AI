type FirefoxSidebar = { open: () => Promise<void> };

/**
 * SOURCE OF TRUTH KEYWORDS: openSidePanel, chrome.sidePanel, sidebarAction, Firefox sidebar, user gesture
 * WHAT:  Opens the Sumz panel: Chrome's side panel or Firefox's sidebar.
 * WHY:   Both browsers only allow this inside a user gesture handler, so callers must call it first,
 *        before any await. Firefox's sidebarAction isn't in the Chrome-based types, so it's narrowed at runtime.
 * WHERE: extension/entrypoints/background.ts.
 */
export function openSidePanel(windowId: number | undefined): Promise<void> {
  const sidebar = firefoxSidebar();
  if (sidebar) return sidebar.open();
  if (windowId === undefined) return Promise.resolve();
  return browser.sidePanel.open({ windowId });
}

function firefoxSidebar(): FirefoxSidebar | null {
  const candidate: unknown = Reflect.get(browser, "sidebarAction");
  return isFirefoxSidebar(candidate) ? candidate : null;
}

function isFirefoxSidebar(value: unknown): value is FirefoxSidebar {
  return typeof value === "object" && value !== null && "open" in value && typeof value.open === "function";
}
