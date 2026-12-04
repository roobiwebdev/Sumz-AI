import { formatMetric, type MetricFormat } from "@/lib/metric-format";
import type { ChartSeries } from "./series";

/**
 * SOURCE OF TRUTH KEYWORDS: ChartDataTable, visually hidden table, screen reader chart data, accessible chart, sr-only
 * WHAT:  The chart's numbers as a real table that only screen readers see.
 * WHY:   An SVG drawing can't be read point by point; the table gives assistive tech the same data.
 *        The sr-only wrapper is a div because tables grow to fit their content and ignore width: 1px.
 * WHERE: LineChart, StackedBars, Donut.
 */
export function ChartDataTable({
  caption,
  labels,
  series,
  format,
}: {
  caption: string;
  labels: string[];
  series: ChartSeries[];
  format: MetricFormat;
}) {
  return (
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            {series.map((entry) => (
              <th key={entry.key} scope="col">
                {entry.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {labels.map((label, index) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {series.map((entry) => (
                <td key={entry.key}>{formatMetric(entry.values[index] ?? 0, format)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
