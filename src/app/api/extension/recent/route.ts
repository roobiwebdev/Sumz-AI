import { extensionJson, extensionPreflight, withExtensionAuth } from "@/server/extension-http";
import { recentForExtension } from "@/server/extension";
import { serverEnv } from "@/server/env";

export const GET = withExtensionAuth({ scope: "read", perMinute: serverEnv.API_RATE_LIMIT_PER_MINUTE }, async (request, principal) =>
  extensionJson(request, { summaries: await recentForExtension(principal.userId) }),
);

export const OPTIONS = extensionPreflight;
