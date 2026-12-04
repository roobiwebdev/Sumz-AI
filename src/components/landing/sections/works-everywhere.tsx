import { AppWindow, Braces, PanelRight, Puzzle, Rss, Webhook } from "lucide-react";

const SURFACES = [
  { icon: AppWindow, label: "Web app" },
  { icon: Puzzle, label: "Chrome" },
  { icon: PanelRight, label: "Firefox" },
  { icon: Braces, label: "REST API" },
  { icon: Rss, label: "RSS" },
  { icon: Webhook, label: "Webhooks" },
] as const;

/**
 * SOURCE OF TRUTH KEYWORDS: WorksEverywhere, surfaces strip, web app, Chrome, Firefox, REST API, RSS, webhooks
 * WHAT:  The "Works wherever you read" strip listing every place Sumz runs, with generic icons.
 * WHY:   Replaces a partner-logo strip honestly: these are Sumz's own surfaces, not customers.
 * WHERE: src/app/page.tsx, below the hero.
 */
export function WorksEverywhere() {
  return (
    <section aria-labelledby="surfaces-title" className="relative px-4 pt-10 pb-6 text-center sm:pt-16">
      <p id="surfaces-title" className="text-sm text-subtle">
        Works wherever you read
      </p>
      <ul className="mx-auto mt-6 flex max-w-4xl flex-wrap items-center justify-center gap-x-10 gap-y-4 text-muted sm:gap-x-12">
        {SURFACES.map((surface) => (
          <li key={surface.label} className="inline-flex items-center gap-2 font-display text-lg font-bold">
            <surface.icon className="size-5 text-subtle" aria-hidden />
            {surface.label}
          </li>
        ))}
      </ul>
    </section>
  );
}
