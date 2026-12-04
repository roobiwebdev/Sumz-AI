import { extensionJson, extensionPreflight, withExtensionAuth } from "@/server/extension-http";
import { revokeExtensionKey } from "@/server/extension";
import { serverEnv } from "@/server/env";

export const POST = withExtensionAuth({ scope: "read", perMinute: serverEnv.API_RATE_LIMIT_PER_MINUTE }, async (request, principal) =>
  extensionJson(request, { revoked: await revokeExtensionKey(principal.userId, principal.apiKeyId) }),
);

export const OPTIONS = extensionPreflight;
