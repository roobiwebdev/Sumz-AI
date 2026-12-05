/**
 * SOURCE OF TRUTH KEYWORDS: theme, THEME_STORAGE_KEY, ThemePreference, light mode, dark mode, system theme, themeScript
 * WHAT:  The theme preference model and the tiny inline script that applies it before first paint.
 * WHY:   html[data-theme] must be set before the page paints or light-mode users see a dark flash.
 *        "system" follows prefers-color-scheme and keeps following it while the page is open.
 *        The `dark` class is set alongside it because Fumadocs (the /docs UI) styles dark mode with `.dark`;
 *        this keeps one theme system instead of running next-themes as well.
 * WHERE: src/app/layout.tsx (script), src/components/ui/theme-toggle.tsx (switch).
 */
export const THEME_STORAGE_KEY = "sumz-theme";

export const THEME_PREFERENCES = ["light", "dark", "system"] as const;

export type ThemePreference = (typeof THEME_PREFERENCES)[number];

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === "string" && THEME_PREFERENCES.some((preference) => preference === value);
}

export const themeScript = `(function(){try{var p=localStorage.getItem("${THEME_STORAGE_KEY}");if(p!=="light"&&p!=="dark"){p=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"}var d=document.documentElement;d.dataset.theme=p;d.classList.toggle("dark",p==="dark")}catch(e){document.documentElement.dataset.theme="dark";document.documentElement.classList.add("dark")}})()`;

/**
 * SOURCE OF TRUTH KEYWORDS: applyResolvedTheme, data-theme, dark class, Fumadocs theme bridge
 * WHAT:  Writes a resolved theme to <html>: data-theme for the Ember tokens and the `dark` class for Fumadocs.
 * WHERE: src/components/ui/theme-toggle.tsx (the inline themeScript does the same before paint).
 */
export function applyResolvedTheme(theme: "light" | "dark"): void {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle("dark", theme === "dark");
}
