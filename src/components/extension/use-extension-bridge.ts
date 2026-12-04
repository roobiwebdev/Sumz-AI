"use client";

import { useCallback, useEffect, useState } from "react";
import { CONNECT_MESSAGE, readyMessageSchema, storedMessageSchema } from "@/lib/extension-contract";

const PING_INTERVAL_MS = 400;
const DETECT_TIMEOUT_MS = 3_000;
const STORE_TIMEOUT_MS = 6_000;

export type BridgeStatus = "detecting" | "ready" | "missing";

/**
 * SOURCE OF TRUTH KEYWORDS: useExtensionBridge, postMessage bridge, extension handshake, sumz:ping, sumz:ready, sumz:stored, deliver key
 * WHAT:  Talks to the extension's content script on /extension/connect through window.postMessage: detects it
 *        (ping → ready), hands it the new key and waits for its "stored" receipt.
 * WHY:   The content script is the only extension code that can see this page. Messages are only sent to and
 *        accepted from this page's own origin and window, so other frames and sites can't join in.
 * WHERE: src/components/extension/connect-panel.tsx.
 */
export function useExtensionBridge(state: string) {
  const [status, setStatus] = useState<BridgeStatus>("detecting");

  useEffect(() => {
    const onReady = (event: MessageEvent) => {
      if (isOwnWindow(event) && readyMessageSchema.safeParse(event.data).success) setStatus("ready");
    };
    window.addEventListener("message", onReady);
    const ping = window.setInterval(() => window.postMessage({ type: CONNECT_MESSAGE.ping }, window.location.origin), PING_INTERVAL_MS);
    const giveUp = window.setTimeout(() => setStatus((current) => (current === "ready" ? current : "missing")), DETECT_TIMEOUT_MS);
    window.postMessage({ type: CONNECT_MESSAGE.ping }, window.location.origin);
    return () => {
      window.removeEventListener("message", onReady);
      window.clearInterval(ping);
      window.clearTimeout(giveUp);
    };
  }, []);

  const deliverKey = useCallback((key: string) => deliver(state, key), [state]);
  return { status, deliverKey };
}

function deliver(state: string, key: string): Promise<boolean> {
  return new Promise((resolve) => {
    const finish = (stored: boolean) => {
      window.removeEventListener("message", onStored);
      window.clearTimeout(timeout);
      resolve(stored);
    };
    const onStored = (event: MessageEvent) => {
      if (!isOwnWindow(event)) return;
      const receipt = storedMessageSchema.safeParse(event.data);
      if (receipt.success && receipt.data.state === state) finish(receipt.data.ok);
    };
    const timeout = window.setTimeout(() => finish(false), STORE_TIMEOUT_MS);
    window.addEventListener("message", onStored);
    window.postMessage({ type: CONNECT_MESSAGE.connected, state, key }, window.location.origin);
  });
}

function isOwnWindow(event: MessageEvent): boolean {
  return event.source === window && event.origin === window.location.origin;
}
