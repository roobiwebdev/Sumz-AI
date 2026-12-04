const LIGHT_SCHEME = "(prefers-color-scheme: light)";

/**
 * SOURCE OF TRUTH KEYWORDS: panel theme, data-theme, prefers-color-scheme, light mode, dark mode, no flash
 * WHAT:  Sets html[data-theme] from the browser's color scheme and keeps it in sync when the scheme changes.
 * WHY:   brand.css switches every token on html[data-theme="light"]. Loaded as a classic blocking script in the
 *        panel's <head> (inline scripts are blocked by the extension CSP), so the first paint is already themed.
 * WHERE: extension/entrypoints/sidepanel/index.html.
 */
export default defineUnlistedScript(() => {
  const query = window.matchMedia(LIGHT_SCHEME);
  const apply = () => {
    document.documentElement.dataset.theme = query.matches ? "light" : "dark";
  };
  apply();
  query.addEventListener("change", apply);
});
