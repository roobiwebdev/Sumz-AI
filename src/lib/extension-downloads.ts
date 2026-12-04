/**
 * SOURCE OF TRUTH KEYWORDS: extension downloads, sumz-extension.zip, firefox zip, chrome zip, download links
 * WHAT:  Public paths of the packaged extension builds (copied by `npm run zip` in /extension).
 * WHERE: src/app/extension/page.tsx, extension/scripts/publish-zip.mjs (writes these files).
 */
export const EXTENSION_DOWNLOADS = {
  chrome: "/downloads/sumz-extension.zip",
  firefox: "/downloads/sumz-extension-firefox.zip",
} as const;
