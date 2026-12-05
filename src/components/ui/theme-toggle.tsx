"use client";

import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { applyResolvedTheme, isThemePreference, THEME_STORAGE_KEY, type ThemePreference } from "@/lib/theme";

const OPTIONS: { value: ThemePreference; label: string; icon: LucideIcon }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

const SYSTEM_LIGHT_QUERY = "(prefers-color-scheme: light)";
const listeners = new Set<() => void>();

function readPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

function applyPreference(preference: ThemePreference): void {
  const systemLight = window.matchMedia(SYSTEM_LIGHT_QUERY).matches;
  applyResolvedTheme(preference === "system" ? (systemLight ? "light" : "dark") : preference);
}

function savePreference(preference: ThemePreference): void {
  try {
    if (preference === "system") localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Private mode: the choice still applies for this page view.
  }
  applyPreference(preference);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function useThemePreference(): ThemePreference {
  return useSyncExternalStore(subscribe, readPreference, () => "system");
}

function useFollowSystem(preference: ThemePreference): void {
  useEffect(() => {
    if (preference !== "system") return;
    const media = window.matchMedia(SYSTEM_LIGHT_QUERY);
    const follow = () => applyPreference("system");
    media.addEventListener("change", follow);
    return () => media.removeEventListener("change", follow);
  }, [preference]);
}

/**
 * SOURCE OF TRUTH KEYWORDS: ThemeToggle, theme switch, light dark system, appearance control
 * WHAT:  A segmented Light / Dark / System switch that saves the choice and updates html[data-theme].
 * WHY:   One control for the landing nav, the app sidebar and the mobile drawer, all in sync.
 * WHERE: src/components/landing/nav.tsx, src/components/app/app-shell.tsx, the /docs header.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const preference = useThemePreference();
  useFollowSystem(preference);
  const choose = useCallback((value: ThemePreference) => savePreference(value), []);
  return (
    <div role="radiogroup" aria-label="Color theme" className={cn("inline-flex items-center gap-0.5 rounded-full border border-border bg-surface p-0.5", className)}>
      {OPTIONS.map((option) => {
        const active = option.value === preference;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={option.label}
            title={option.label}
            onClick={() => choose(option.value)}
            className={cn(
              "inline-flex size-7 items-center justify-center rounded-full transition-colors",
              active ? "bg-surface-overlay text-foreground" : "text-subtle hover:text-foreground",
            )}
          >
            <option.icon className="size-3.5" aria-hidden />
          </button>
        );
      })}
    </div>
  );
}
