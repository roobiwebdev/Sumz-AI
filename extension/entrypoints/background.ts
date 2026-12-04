import { CLOSE_CONNECT_TAB } from "../lib/messages";
import { openSidePanel } from "../lib/side-panel";
import { pendingRunItem } from "../lib/storage";

const MENU_ID = "sumz-summarize";
const COMMAND = "summarize-page";

type Tab = { id?: number; windowId?: number };

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(() => {
    browser.contextMenus.create({ id: MENU_ID, title: "Summarize with Sumz", contexts: ["page"] });
  });

  (browser.action ?? browser.browserAction).onClicked.addListener((tab) => {
    void openSidePanel(tab.windowId);
  });

  browser.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === MENU_ID && tab) summarizeTab(tab);
  });

  browser.commands.onCommand.addListener((command, tab) => {
    if (command === COMMAND && tab) summarizeTab(tab);
  });

  browser.runtime.onMessage.addListener((message: unknown, sender) => {
    if (message === CLOSE_CONNECT_TAB && sender.tab?.id !== undefined) void browser.tabs.remove(sender.tab.id);
  });
});

/** Opens the panel inside the user gesture, then leaves a request the panel picks up when it loads. */
function summarizeTab(tab: Tab): void {
  void openSidePanel(tab.windowId);
  if (tab.id !== undefined) void pendingRunItem.setValue({ tabId: tab.id, requestedAt: Date.now() });
}
