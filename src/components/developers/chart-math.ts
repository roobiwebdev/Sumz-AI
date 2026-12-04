import { PLOT_SIZE } from "@/components/admin/charts/scale";

export type PlotPoint = { x: number; y: number };

const TICK_INTERVALS = 4;
const INTEGER_STEPS = [1, 2, 3, 4, 5, 6, 8, 10];

/**
 * SOURCE OF TRUTH KEYWORDS: requestTicks, integer axis ticks, smoothPath, smoothAreaPath, monotone curve, chart math
 * WHAT:  Integer y-axis ticks for request counts, and a monotone cubic curve (no overshoot below zero or above
 *        a peak) through points in the 0..100 plot box, as a line or a filled area.
 * WHY:   Request counts are whole numbers, so ticks never read "0.5"; the monotone curve gives the InsightX
 *        smooth look without inventing peaks between days.
 * WHERE: UsageChart.
 */
export function requestTicks(peak: number): number[] {
  const rough = Math.max(1, peak) / TICK_INTERVALS;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const multiplier = INTEGER_STEPS.find((candidate) => candidate * magnitude >= rough) ?? 10;
  const step = Math.max(1, Math.ceil(multiplier * magnitude));
  return Array.from({ length: TICK_INTERVALS + 1 }, (_, index) => index * step);
}

export function smoothPath(points: PlotPoint[]): string {
  const [first] = points;
  if (!first) return "";
  const slopes = tangents(points);
  let path = `M${first.x},${first.y}`;
  for (let index = 1; index < points.length; index += 1) {
    const from = points[index - 1];
    const to = points[index];
    if (!from || !to) continue;
    const third = (to.x - from.x) / 3;
    const startSlope = slopes[index - 1] ?? 0;
    const endSlope = slopes[index] ?? 0;
    path += ` C${from.x + third},${from.y + startSlope * third} ${to.x - third},${to.y - endSlope * third} ${to.x},${to.y}`;
  }
  return path;
}

export function smoothAreaPath(points: PlotPoint[]): string {
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last) return "";
  return `${smoothPath(points)} L${last.x},${PLOT_SIZE} L${first.x},${PLOT_SIZE} Z`;
}

function secant(from: PlotPoint, to: PlotPoint): number {
  return (to.y - from.y) / (to.x - from.x || 1);
}

function tangents(points: PlotPoint[]): number[] {
  return points.map((point, index) => {
    const previous = points[index - 1];
    const next = points[index + 1];
    if (!previous && next) return secant(point, next);
    if (previous && !next) return secant(previous, point);
    if (!previous || !next) return 0;
    const left = secant(previous, point);
    const right = secant(point, next);
    if (left * right <= 0) return 0;
    const blended = (left * (next.x - point.x) + right * (point.x - previous.x)) / (next.x - previous.x);
    return Math.sign(left) * Math.min(Math.abs(left), Math.abs(right), Math.abs(blended) / 2) * 2;
  });
}
