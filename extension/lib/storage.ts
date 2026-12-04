import { storage } from "wxt/utils/storage";

export type PendingRun = { tabId: number; requestedAt: number };

/**
 * SOURCE OF TRUTH KEYWORDS: apiKeyItem, connectStateItem, pendingRunItem, chrome.storage.local, chrome.storage.session, extension storage
 * WHAT:  Every value the extension keeps: the API key (local), the one-time connect state (local) and the
 *        "summarize this tab" request from the context menu or shortcut (session, cleared when the browser closes).
 * WHY:   Typed items in one place, so the panel, background and content script read and write the same keys.
 * WHERE: extension/entrypoints/*, extension/components/use-*.ts.
 */
export const apiKeyItem = storage.defineItem<string>("local:apiKey");
export const connectStateItem = storage.defineItem<string>("local:connectState");
export const pendingRunItem = storage.defineItem<PendingRun>("session:pendingRun");

export const PENDING_RUN_MAX_AGE_MS = 30_000;

export function newConnectState(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
