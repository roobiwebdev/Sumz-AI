import { useCallback, useEffect, useState } from "react";
import { SumzApiError, sumzApi } from "../lib/api";
import type { ExtensionSummary, ExtensionUsage, MeResponse } from "../lib/contract";
import { apiKeyItem } from "../lib/storage";

export type Account = {
  profile: MeResponse | null;
  recent: ExtensionSummary[];
  recentLoaded: boolean;
  refresh: () => void;
  afterSummary: (usage: ExtensionUsage) => void;
};

/**
 * SOURCE OF TRUTH KEYWORDS: useAccount, profile, usage meter, recent summaries, signOutOnUnauthorized, disconnect
 * WHAT:  Loads the signed-in user's name, today's usage and five latest summaries, and reloads them on demand.
 * WHY:   A 401 means the key was revoked (reconnected elsewhere, deleted, or the user was banned), so the stored
 *        key is dropped and the panel falls back to the Connect screen.
 * WHERE: extension/components/panel.tsx.
 */
export function useAccount(key: string): Account {
  const [profile, setProfile] = useState<MeResponse | null>(null);
  const [recent, setRecent] = useState<ExtensionSummary[]>([]);
  const [recentLoaded, setRecentLoaded] = useState(false);

  const refresh = useCallback(() => {
    sumzApi.me(key).then(setProfile, signOutOnUnauthorized);
    sumzApi.recent(key).then((response) => {
      setRecent(response.summaries);
      setRecentLoaded(true);
    }, signOutOnUnauthorized);
  }, [key]);

  const afterSummary = useCallback(
    (usage: ExtensionUsage) => {
      setProfile((current) => (current ? { ...current, usage } : current));
      sumzApi.recent(key).then((response) => setRecent(response.summaries), signOutOnUnauthorized);
    },
    [key],
  );

  useEffect(refresh, [refresh]);
  return { profile, recent, recentLoaded, refresh, afterSummary };
}

export async function disconnect(key: string): Promise<void> {
  await sumzApi.disconnect(key).catch(() => undefined);
  await apiKeyItem.removeValue();
}

function signOutOnUnauthorized(error: unknown): void {
  if (error instanceof SumzApiError && error.status === 401) void apiKeyItem.removeValue();
}
