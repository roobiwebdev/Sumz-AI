import Link from "next/link";
import { Logo } from "@/components/ui/logo";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/#product", label: "Overview" },
      { href: "/#chat", label: "Chat" },
      { href: "/extension", label: "Browser extension" },
      { href: "/#pricing", label: "Pricing" },
      { href: "/#faq", label: "Questions" },
    ],
  },
  {
    title: "Developers",
    links: [
      { href: "/docs/api", label: "API docs" },
      { href: "/api/v1/openapi.json", label: "OpenAPI spec" },
      { href: "/app/developers", label: "API keys" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/sign-up", label: "Create account" },
      { href: "/sign-in", label: "Sign in" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
] as const;

/**
 * SOURCE OF TRUTH KEYWORDS: Footer, landing footer, site links, marketing footer, copyright
 * WHAT:  The marketing footer: logo and tagline, link columns, GitHub and copyright.
 * WHERE: src/app/page.tsx, src/app/extension/page.tsx, src/app/privacy/page.tsx.
 */
export function Footer() {
  return (
    <footer className="border-t border-border px-4 pt-14 pb-10">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 md:grid-cols-[minmax(0,1fr)_auto]">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-3 text-sm text-muted">Read less. Know more. Three clear sentences from any article, kept in a library you can talk to.</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-10 text-sm sm:grid-cols-3">
          {COLUMNS.map((column) => (
            <div key={column.title}>
              <p className="font-mono text-[11px] tracking-wider text-subtle uppercase">{column.title}</p>
              <ul className="mt-3 space-y-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-muted transition-colors hover:text-foreground">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="mx-auto mt-12 flex max-w-6xl flex-col gap-2 border-t border-border pt-6 text-xs text-subtle sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} Sumz AI. Built by Roobi.</p>
        <a href="https://github.com/roobiwebdev/Sumz-AI" className="transition-colors hover:text-foreground" target="_blank" rel="noreferrer">
          Source on GitHub
        </a>
      </div>
    </footer>
  );
}
