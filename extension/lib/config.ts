import { appUrlFor } from "./app-url";

/**
 * SOURCE OF TRUTH KEYWORDS: APP_URL, app origin, connect url, library url, extension config
 * WHAT:  The Sumz app URL baked in at build time, and the app pages the extension links to.
 * WHERE: extension/lib/api.ts, extension/entrypoints/*.
 */
export const APP_URL = appUrlFor(import.meta.env.MODE, import.meta.env.WXT_APP_URL);

export const appLinks = {
  connect: (state: string) => `${APP_URL}/extension/connect?state=${encodeURIComponent(state)}`,
  library: `${APP_URL}/app`,
  signUp: `${APP_URL}/sign-up`,
  privacy: `${APP_URL}/privacy`,
} as const;
