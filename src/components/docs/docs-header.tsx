import { FileJson } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const HEADER_LINK = "hidden items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-raised hover:text-foreground md:inline-flex";

/**
 * SOURCE OF TRUTH KEYWORDS: DocsHeader, docs top bar, docs navigation, Get API key, back to app, docs theme toggle
 * WHAT:  The sticky top bar above the Fumadocs layout: logo, links back to the site and the app, the OpenAPI
 *        file, the shared ThemeToggle and the "Get API key" button. Its height is --fd-banner-height.
 * WHY:   Fumadocs' own theme switch is off (one theme system: ours), so the toggle lives here.
 * WHERE: src/app/docs/layout.tsx.
 */
export function DocsHeader() {
  return (
    <header className="sticky top-0 z-40 h-(--fd-banner-height) border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="flex h-full items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Logo />
          <span aria-hidden className="hidden h-5 w-px bg-border-strong sm:block" />
          <span className="hidden font-mono text-[11px] tracking-wider text-muted uppercase sm:inline">Docs</span>
        </div>
        <nav aria-label="Site" className="flex items-center gap-1 sm:gap-2">
          <Link href="/" className={HEADER_LINK}>
            Home
          </Link>
          <Link href="/app" className={HEADER_LINK}>
            Dashboard
          </Link>
          <a href="/api/v1/openapi.json" className={HEADER_LINK}>
            <FileJson className="size-4" aria-hidden /> OpenAPI
          </a>
          <ThemeToggle />
          <ButtonLink href="/app/developers" size="sm" className="px-3.5 sm:px-4">
            Get API key
          </ButtonLink>
        </nav>
      </div>
    </header>
  );
}
