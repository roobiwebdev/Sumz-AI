import { useEffect, useState } from "react";
import { apiKeyItem } from "../lib/storage";

export type KeyState = { status: "loading" } | { status: "signed-out" } | { status: "signed-in"; key: string };

/**
 * SOURCE OF TRUTH KEYWORDS: useApiKey, signed in, signed out, storage watch, extension auth state
 * WHAT:  The stored API key as live React state; it flips to signed-in the moment the connect page stores a key.
 * WHERE: extension/components/app.tsx.
 */
export function useApiKey(): KeyState {
  const [state, setState] = useState<KeyState>({ status: "loading" });
  useEffect(() => {
    const apply = (key: string | null) => setState(key ? { status: "signed-in", key } : { status: "signed-out" });
    void apiKeyItem.getValue().then(apply);
    return apiKeyItem.watch(apply);
  }, []);
  return state;
}
