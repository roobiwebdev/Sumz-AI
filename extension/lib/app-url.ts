/**
 * SOURCE OF TRUTH KEYWORDS: appUrlFor, app base URL, WXT_APP_URL, sumz.roobi.dev, localhost:3102, build mode
 * WHAT:  Picks the Sumz web app URL the extension talks to, from an explicit override or the build mode.
 * WHY:   Production builds point at https://sumz.roobi.dev and dev builds at the local Next server; both
 *        wxt.config.ts (host permission) and the runtime code (fetch, connect page) must agree.
 * WHERE: extension/wxt.config.ts, extension/lib/config.ts.
 */
export const PRODUCTION_APP_URL = "https://sumz.roobi.dev";
export const DEVELOPMENT_APP_URL = "http://localhost:3102";

export function appUrlFor(mode: string, override: string | undefined): string {
  const chosen = override?.trim() || (mode === "development" ? DEVELOPMENT_APP_URL : PRODUCTION_APP_URL);
  return new URL(chosen).origin;
}

/** Match pattern for the app's pages. Ports are left out because Firefox rejects them in match patterns. */
export function appMatchPattern(appUrl: string): string {
  const url = new URL(appUrl);
  return `${url.protocol}//${url.hostname}/*`;
}
