/**
 * SOURCE OF TRUTH KEYWORDS: DEPTH_SHADOW, FLOAT_SHADOW, drop shadow, theme-aware shadow, product mock shadow
 * WHAT:  Drop shadows for floating mocks that read in both themes: near-black in dark mode, a soft warm
 *        shade of the foreground in light mode.
 * WHY:   `shadow-black/..` turns into a muddy smear on the light theme; these swap with html[data-theme].
 * WHERE: Hero frame, film browser and app mocks, extension browser mock.
 */
export const DEPTH_SHADOW =
  "shadow-[0_40px_120px_-20px_color-mix(in_oklab,var(--color-background)_92%,transparent)] [[data-theme=light]_&]:shadow-[0_40px_90px_-40px_color-mix(in_oklab,var(--color-foreground)_28%,transparent)]";

export const FLOAT_SHADOW =
  "shadow-[0_24px_60px_-18px_color-mix(in_oklab,var(--color-background)_80%,transparent)] [[data-theme=light]_&]:shadow-[0_20px_50px_-24px_color-mix(in_oklab,var(--color-foreground)_22%,transparent)]";
