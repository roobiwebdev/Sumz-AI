"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";

/**
 * SOURCE OF TRUTH KEYWORDS: useHoverIndex, chart hover, nearest point, pointer tracking, keyboard chart navigation, tooltip index
 * WHAT:  Tracks which x position of a chart is active, from the pointer or the arrow keys.
 * WHY:   Line and bar charts share one hover model so tooltips behave the same, and keyboard users can
 *        step through points (Left/Right, Home/End) instead of needing a mouse.
 * WHERE: LineChart, StackedBars.
 */
export function useHoverIndex(count: number, mode: "point" | "band") {
  const [index, setIndex] = useState<number | null>(null);

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const next = mode === "band" ? Math.floor(ratio * count) : Math.round(ratio * (count - 1));
    setIndex(Math.min(count - 1, Math.max(0, next)));
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const moves: Record<string, (current: number) => number> = {
      ArrowLeft: (current) => current - 1,
      ArrowRight: (current) => current + 1,
      Home: () => 0,
      End: () => count - 1,
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    setIndex((current) => Math.min(count - 1, Math.max(0, move(current ?? count - 1))));
  }

  return {
    index,
    handlers: {
      onPointerMove,
      onPointerLeave: () => setIndex(null),
      onKeyDown,
      onBlur: () => setIndex(null),
    },
  };
}
