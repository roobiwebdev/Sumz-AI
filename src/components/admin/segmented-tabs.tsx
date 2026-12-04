"use client";

import { segmentedItem, segmentedTrack } from "./segmented-styles";

/**
 * SOURCE OF TRUTH KEYWORDS: SegmentedTabs, tablist, client switch, chart metric picker, domain ranking toggle
 * WHAT:  A tablist in the segmented-control look for switches held in client state.
 * WHY:   Switching a chart metric or a table ranking needs no request, only a re-render.
 * WHERE: ActivityChart, DomainHealthTable.
 */
export function SegmentedTabs<Value extends string>({
  label,
  options,
  value,
  onChange,
  size = "sm",
}: {
  label: string;
  options: ReadonlyArray<{ value: Value; label: string }>;
  value: Value;
  onChange: (next: Value) => void;
  size?: "sm" | "md";
}) {
  return (
    <div role="tablist" aria-label={label} className={segmentedTrack}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={value === option.value}
          onClick={() => onChange(option.value)}
          className={segmentedItem(value === option.value, size)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
