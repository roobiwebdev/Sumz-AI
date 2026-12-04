/**
 * SOURCE OF TRUTH KEYWORDS: ChartTone, CHART_TONES, chart colors, series color, stroke fill classes, legend swatch
 * WHAT:  The brand colors a chart series can use, as complete Tailwind class names for SVG strokes,
 *        fills, swatches and text.
 * WHY:   Charts use theme tokens only (no hex), and Tailwind only generates classes it can see written out
 *        in full, so each tone lists its literal classes once.
 * WHERE: src/components/admin/charts/*.
 */
export type ChartTone = "brand" | "brandStrong" | "accent" | "accentSoft" | "success" | "danger" | "muted";

type ToneClasses = { stroke: string; fill: string; area: string; swatch: string; text: string };

export const CHART_TONES: Record<ChartTone, ToneClasses> = {
  brand: { stroke: "stroke-brand", fill: "fill-brand", area: "fill-brand/15", swatch: "bg-brand", text: "text-brand" },
  brandStrong: {
    stroke: "stroke-brand-strong",
    fill: "fill-brand-strong",
    area: "fill-brand-strong/15",
    swatch: "bg-brand-strong",
    text: "text-brand-strong",
  },
  accent: { stroke: "stroke-accent", fill: "fill-accent", area: "fill-accent/15", swatch: "bg-accent", text: "text-accent" },
  accentSoft: {
    stroke: "stroke-accent-soft",
    fill: "fill-accent-soft",
    area: "fill-accent-soft/15",
    swatch: "bg-accent-soft",
    text: "text-accent-soft",
  },
  success: { stroke: "stroke-success", fill: "fill-success", area: "fill-success/15", swatch: "bg-success", text: "text-success" },
  danger: { stroke: "stroke-danger", fill: "fill-danger", area: "fill-danger/10", swatch: "bg-danger", text: "text-danger" },
  muted: { stroke: "stroke-subtle", fill: "fill-subtle", area: "fill-subtle/15", swatch: "bg-subtle", text: "text-subtle" },
};
