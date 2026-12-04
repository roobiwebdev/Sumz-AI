import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/landing/footer";
import { Nav } from "@/components/landing/nav";
import { getSession } from "@/server/session";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Sumz AI and the Sumz browser extension collect, why, and how to delete it.",
};

const UPDATED = "December 4, 2026";

const SECTIONS = [
  {
    title: "What we collect",
    items: [
      "Your account: name, email address and a hashed password, or your Google profile if you sign in with Google.",
      "The links you summarize, the article text we read to summarize them (capped at 40,000 characters) and the summaries.",
      "Usage records for each summary: time, the site's domain, tokens used and how long each step took. These never contain article text.",
    ],
  },
  {
    title: "The browser extension",
    items: [
      "The extension does nothing until you press Summarize, use Alt+Shift+S or pick Summarize with Sumz from the right-click menu.",
      "When you do, it reads the article on that one tab with Mozilla Readability and sends the page address, title and article text to Sumz. Nothing else on the page leaves your browser.",
      "It doesn't read your browsing history, other tabs, cookies or form fields, and it has no access to any site except Sumz itself.",
      "It stores one thing on your device: the key that connects it to your account. Disconnect deletes the key from your device and from our servers.",
    ],
  },
  {
    title: "How we use it",
    items: [
      "To make and store your summaries and show them back to you.",
      "Article text is sent to OpenAI to write the summary. OpenAI doesn't use API data to train its models.",
      "Usage records enforce the daily allowance and help us keep costs and reliability in check.",
      "We don't sell your data, show ads or share it with anyone except the processors that run the service (Vercel, Neon, OpenAI and Resend for email).",
    ],
  },
  {
    title: "Your choices",
    items: [
      "Delete any summary from your library and it's gone from our database.",
      "Disconnect the extension at any time from its panel.",
      "To delete your account and everything in it, contact us through the link below and we'll do it within 30 days.",
    ],
  },
] as const;

export default async function PrivacyPage() {
  const signedIn = Boolean(await getSession());
  return (
    <>
      <Nav signedIn={signedIn} />
      <main className="relative isolate px-4 pt-36 pb-24 sm:pt-44">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-stars opacity-60 [[data-theme=light]_&]:hidden" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-beams" />
        <article className="mx-auto max-w-2xl">
          <p className="font-mono text-[11px] tracking-wider text-brand uppercase">Privacy</p>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-balance sm:text-5xl">
            Your reading <span className="text-gradient-brand">stays yours</span>
          </h1>
          <p className="mt-4 text-muted">
            This page explains what Sumz AI and the <Link href="/extension" className="text-foreground underline underline-offset-4">Sumz browser extension</Link> collect and why. Last updated {UPDATED}.
          </p>
          {SECTIONS.map((section) => (
            <section key={section.title} className="card-surface mt-6 rounded-3xl p-6 first-of-type:mt-12 sm:p-8">
              <h2 className="font-display text-2xl font-bold tracking-tight">{section.title}</h2>
              <ul className="mt-4 space-y-3">
                {section.items.map((item) => (
                  <li key={item} className="flex gap-3 text-muted">
                    <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <section className="glow-card mt-6 rounded-3xl p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold">Questions</h2>
            <p className="mt-2 text-muted">
              Open an issue on the project&apos;s{" "}
              <a href="https://github.com/roobiwebdev/Sumz-AI" className="text-foreground underline underline-offset-4" target="_blank" rel="noreferrer">
                GitHub page
              </a>
              .
            </p>
          </section>
        </article>
      </main>
      <Footer />
    </>
  );
}
