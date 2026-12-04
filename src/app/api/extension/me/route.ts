import { extensionError, extensionJson, extensionPreflight, withExtensionAuth } from "@/server/extension-http";
import { extensionProfile } from "@/server/extension";
import { serverEnv } from "@/server/env";

export const GET = withExtensionAuth({ scope: "read", perMinute: serverEnv.API_RATE_LIMIT_PER_MINUTE }, async (request, principal) => {
  const profile = await extensionProfile(principal.userId);
  if (!profile) return extensionError(request, 401, "unauthorized", "Connect the extension to your Sumz account again.");
  return extensionJson(request, profile);
});

export const OPTIONS = extensionPreflight;
