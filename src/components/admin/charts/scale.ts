/**
 * SOURCE OF TRUTH KEYWORDS: niceMax, tickCount, axisTicks, linePoints, linePath, areaPath, chart scale, viewBox coordinates
 * WHAT:  Pure math for the hand-rolled charts: a rounded axis maximum, evenly spaced ticks and smooth (monotone)
 *        SVG paths in a 0..100 viewBox.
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
  const points = values.map((value, index) => ({ x: xAt(index, values.length), y: yAt(value, max) }));
  const first = points[0];
  if (!first) return "";
  const tangents = monotoneTangents(points);
  const segments = points.slice(1).map((point, offset) => {
    const previous = points[offset] ?? first;
    const third = (point.x - previous.x) / 3;
    const startSlope = tangents[offset] ?? 0;
    const endSlope = tangents[offset + 1] ?? 0;
    return `C${previous.x + third},${previous.y + startSlope * third} ${point.x - third},${point.y - endSlope * third} ${point.x},${point.y}`;
  });
  return [`M${first.x},${first.y}`, ...segments].join(" ");
}

export function areaPath(values: number[], max: number): string {
  if (values.length === 0) return "";
  return `${linePath(values, max)} L${xAt(values.length - 1, values.length)},${PLOT_SIZE} L${xAt(0, values.length)},${PLOT_SIZE} Z`;
}

type Point = { x: number; y: number };

const MONOTONE_LIMIT = 9;

/* Fritsch–Carlson tangents: a smooth curve that never overshoots a data point, so a run of zeros stays flat. */
function monotoneTangents(points: Point[]): number[] {
  const slopes = points.slice(1).map((point, index) => {
    const previous = points[index] ?? point;
    return (point.y - previous.y) / (point.x - previous.x || 1);
  });
  const tangents = points.map((_, index) => {
    const before = slopes[index - 1];
    const after = slopes[index];
    if (before === undefined) return after ?? 0;
    if (after === undefined) return before;
    return before * after <= 0 ? 0 : (before + after) / 2;
  });
  slopes.forEach((slope, index) => {
    if (slope === 0) {
      tangents[index] = 0;
      tangents[index + 1] = 0;
      return;
    }
    const alpha = (tangents[index] ?? 0) / slope;
    const beta = (tangents[index + 1] ?? 0) / slope;
    const magnitude = alpha * alpha + beta * beta;
    if (magnitude <= MONOTONE_LIMIT) return;
    const scale = 3 / Math.sqrt(magnitude);
    tangents[index] = scale * alpha * slope;
    tangents[index + 1] = scale * beta * slope;
  });
  return tangents;
}
