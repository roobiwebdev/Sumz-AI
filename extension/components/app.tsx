import { Panel } from "./panel";
import { SignedOut } from "./signed-out";
import { useApiKey } from "./use-api-key";

/**
 * SOURCE OF TRUTH KEYWORDS: App, side panel root, signed out, signed in
 * WHAT:  The side panel root: the Connect screen without a key, the summarizer with one.
 * WHERE: extension/entrypoints/sidepanel/main.tsx.
 */
export function App() {
  const auth = useApiKey();
  if (auth.status === "loading") return null;
  return auth.status === "signed-in" ? <Panel key={auth.key} apiKey={auth.key} /> : <SignedOut />;
}
