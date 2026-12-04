"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

export type DocsNavGroup = { title: string; items: { id: string; label: string }[] };

/**
 * SOURCE OF TRUTH KEYWORDS: DocsNav, docs sidebar, scrollspy, table of contents, active section
 * WHAT:  The docs table of contents: a sticky sidebar on desktop and a scrollable chip row on phones,
 *        highlighting the section currently in view.
 * WHERE: src/app/docs/api/page.tsx.
 */
export function DocsNav({ groups }: { groups: DocsNavGroup[] }) {
  const active = useActiveSection(groups.flatMap((g) => g.items.map((i) => i.id)));
  return (
    <>
      <nav aria-label="API docs sections" className="sticky top-20 hidden max-h-[calc(100dvh-6rem)] overflow-y-auto pb-10 lg:block">
        {groups.map((group) => (
          <div key={group.title} className="mb-6">
            <p className="mb-2 px-3 text-xs font-semibold tracking-wider text-subtle uppercase">{group.title}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    aria-current={active === item.id ? "location" : undefined}
                    className={cn(
                      "block rounded-lg px-3 py-1.5 text-sm transition-colors",
                      active === item.id ? "bg-surface-raised text-foreground ring-1 ring-border" : "text-muted hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <nav aria-label="API docs sections" className="-mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] lg:hidden">
        <ul className="flex w-max gap-1.5">
          {groups.flatMap((g) => g.items).map((item) => (
            <li key={item.id}>
              <a href={`#${item.id}`} className="block rounded-full border border-border bg-surface px-3 py-1.5 text-xs whitespace-nowrap text-muted hover:text-foreground">
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}

function useActiveSection(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join(",");
  useEffect(() => {
    const elements = key
      .split(",")
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-80px 0px -65% 0px" },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [key]);
  return active;
}
