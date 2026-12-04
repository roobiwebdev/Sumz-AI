import { appMatchPattern } from "../lib/app-url";
import { APP_URL } from "../lib/config";
import { CONNECT_MESSAGE, connectedMessageSchema, pingMessageSchema, type ConnectedMessage } from "../lib/contract";
import { CLOSE_CONNECT_TAB } from "../lib/messages";
import { apiKeyItem, connectStateItem } from "../lib/storage";

const CLOSE_DELAY_MS = 2_500;

/**
 * Runs only on the Sumz app's /extension/connect page. Answers the page's ping, and when the user presses
 * Allow, stores the key the page hands over, but only if the state matches the one this extension created.
 */
export default defineContentScript({
  matches: [appMatchPattern(APP_URL)],
  runAt: "document_start",
  main() {
    if (location.origin !== APP_URL || location.pathname !== "/extension/connect") return;
    window.addEventListener("message", (event) => {
      if (event.source !== window || event.origin !== APP_URL) return;
      if (pingMessageSchema.safeParse(event.data).success) return reply({ type: CONNECT_MESSAGE.ready });
      const connected = connectedMessageSchema.safeParse(event.data);
      if (connected.success) void storeKey(connected.data);
    });
    reply({ type: CONNECT_MESSAGE.ready });
  },
});

async function storeKey(message: ConnectedMessage): Promise<void> {
  const expected = await connectStateItem.getValue();
  const ok = expected !== null && expected === message.state;
  if (ok) {
    await apiKeyItem.setValue(message.key);
    await connectStateItem.removeValue();
  }
  reply({ type: CONNECT_MESSAGE.stored, state: message.state, ok });
  if (ok) window.setTimeout(() => void browser.runtime.sendMessage(CLOSE_CONNECT_TAB), CLOSE_DELAY_MS);
}

function reply(message: { type: string; state?: string; ok?: boolean }): void {
  window.postMessage(message, APP_URL);
}
