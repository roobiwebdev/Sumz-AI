"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { cn } from "@/lib/cn";

export type DocsNavGroup = { title: string; items: { id: string; label: string }[] };

/**
 * SOURCE OF TRUTH KEYWORDS: DocsNav, docs sidebar, scrollspy, table of contents, active section, mobile section select
 * WHAT:  The docs table of contents: a sticky sidebar with an ember active marker on desktop, and a sticky
 *        "On this page" select on phones and tablets. Both follow the section in view.
 * WHY:   A native select is the most usable jump menu on a phone and needs no drawer or focus trap.
 * WHERE: src/app/docs/api/page.tsx.
 */
export function DocsNav({ groups }: { groups: DocsNavGroup[] }) {
  const active = useActiveSection(groups.flatMap((group) => group.items.map((item) => item.id)));
  return (
    <>
      <DesktopNav groups={groups} active={active} />
      <MobileNav groups={groups} active={active} />
    </>
  );
}

function DesktopNav({ groups, active }: { groups: DocsNavGroup[]; active: string | null }) {
  return (
    <nav aria-label="API docs sections" className="scrollbar-brand sticky top-24 hidden max-h-[calc(100dvh-7rem)] overflow-y-auto pr-2 pb-10 lg:block">
      {groups.map((group) => (
        <div key={group.title} className="mb-7">
          <p className="mb-2 px-3 font-mono text-[11px] tracking-wider text-subtle uppercase">{group.title}</p>
          <ul className="space-y-0.5 border-l border-border">
            {group.items.map((item) => {
              const current = active === item.id;
              return (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    aria-current={current ? "location" : undefined}
                    className={cn(
                      "-ml-px block border-l-2 py-1.5 pr-2 pl-3.5 text-sm transition-colors",
                      current ? "border-brand font-medium text-foreground" : "border-transparent text-muted hover:border-border-strong hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function MobileNav({ groups, active }: { groups: DocsNavGroup[]; active: string | null }) {
  const selectId = useId();
  const first = groups[0]?.items[0]?.id ?? "";
  return (
    <div className="sticky top-16 z-30 -mx-4 border-b border-border bg-background/85 px-4 py-2.5 sm:-mx-6 sm:px-6 backdrop-blur-xl lg:hidden">
      <label htmlFor={selectId} className="sr-only">
        Jump to section
      </label>
      <div className="relative">
        <select
          id={selectId}
          value={active ?? first}
          onChange={(event) => {
            window.location.hash = event.target.value;
          }}
          className="h-10 w-full appearance-none rounded-xl border border-border bg-surface pr-10 pl-3.5 text-sm font-medium text-foreground focus:border-brand/70 focus:ring-4 focus:ring-brand/10 focus:outline-none"
        >
          {groups.map((group) => (
            <optgroup key={group.title} label={group.title}>
              {group.items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-subtle" aria-hidden />
      </div>
    </div>
  );
}

const ACTIVE_OFFSET_PX = 140;

function useActiveSection(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join(",");
  useEffect(() => {
    const elements = key
      .split(",")
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);
    let frame = 0;
    // Sections nest (an endpoint sits inside its group), so pick the last heading that has scrolled past the top.
    const update = () => {
      frame = 0;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const passed = elements.filter((element) => element.getBoundingClientRect().top <= ACTIVE_OFFSET_PX);
      const current = atBottom ? elements.at(-1) : passed.at(-1);
      setActive(current?.id ?? elements[0]?.id ?? null);
    };
    const schedule = () => {
      if (frame === 0) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [key]);
  return active;
}
