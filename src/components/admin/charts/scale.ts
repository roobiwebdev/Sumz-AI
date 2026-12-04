/**
 * SOURCE OF TRUTH KEYWORDS: niceMax, tickCount, axisTicks, linePoints, linePath, areaPath, chart scale, viewBox coordinates
 * WHAT:  Pure math for the hand-rolled charts: a rounded axis maximum, evenly spaced ticks and SVG paths
 *        in a 0..100 viewBox.
 * WHY:   Plotting in a fixed 0..100 box stretched with preserveAspectRatio="none" makes every chart
 *        responsive without measuring the DOM; text stays in HTML so it never stretches.
 * WHERE: src/components/admin/charts/*.
 */
export const PLOT_SIZE = 100;

const NICE_STEPS = [1, 2, 2.5, 5, 10];

export function niceMax(value: number): number {
  if (value <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = NICE_STEPS.find((candidate) => candidate * magnitude >= value) ?? 10;
  return step * magnitude;
}

export function tickCount(max: number): number {
  const mantissa = max / 10 ** Math.floor(Math.log10(max));
  return Math.abs(mantissa - 2) < 1e-9 ? 4 : 5;
}

export function axisTicks(max: number, count: number): number[] {
  return Array.from({ length: count + 1 }, (_, index) => (max / count) * index);
}

export function xAt(index: number, length: number): number {
  return length <= 1 ? PLOT_SIZE / 2 : (index / (length - 1)) * PLOT_SIZE;
}

export function yAt(value: number, max: number): number {
  return PLOT_SIZE - (Math.max(0, value) / max) * PLOT_SIZE;
}

export function linePath(values: number[], max: number): string {
  return values.map((value, index) => `${index === 0 ? "M" : "L"}${xAt(index, values.length)},${yAt(value, max)}`).join(" ");
}

export function areaPath(values: number[], max: number): string {
  if (values.length === 0) return "";
  return `${linePath(values, max)} L${xAt(values.length - 1, values.length)},${PLOT_SIZE} L${xAt(0, values.length)},${PLOT_SIZE} Z`;
}
