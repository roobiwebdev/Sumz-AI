import { BookmarkCheck, Download, Gauge, Keyboard, MousePointerClick, Puzzle, ScanText, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BrowserMock } from "@/components/extension/browser-mock";
import { Footer } from "@/components/landing/footer";
import { Nav } from "@/components/landing/nav";
import { Reveal, SectionHeading } from "@/components/landing/reveal";
import { GlowCta } from "@/components/landing/sections/final-cta";
import { ButtonLink, buttonStyles } from "@/components/ui/button";
import { EXTENSION_DOWNLOADS } from "@/lib/extension-downloads";
import { getSession } from "@/server/session";

export const metadata: Metadata = {
  title: "Browser extension",
  description: "Summarize the article you're reading without leaving the tab. Sumz for Chrome and Firefox, with a side panel, a right-click menu and Alt+Shift+S.",
};

const FEATURES = [
  { icon: ScanText, title: "Reads what you see", body: "Sumz reads the article in your tab, so pages behind a login or paywall you have access to work too." },
  { icon: Keyboard, title: "One shortcut", body: "Press Alt+Shift+S on any article. The side panel opens and the summary starts straight away." },
  { icon: MousePointerClick, title: "Right-click to summarize", body: "Pick Summarize with Sumz from the page menu when your hands are already on the mouse." },
  { icon: BookmarkCheck, title: "Saved to your library", body: "Every summary lands in your Sumz library next to the ones you made on the web, with your five latest one click away." },
  { icon: ShieldCheck, title: "Only when you ask", body: "No background reading, no browsing history. The extension touches a page only when you press Summarize." },
  { icon: Gauge, title: "Same allowance", body: "Extension summaries count toward the same daily allowance as the web app, shown live in the panel." },
] as const;

const STEPS = [
  { title: "Download the extension", body: "Get the zip below and unzip it somewhere you'll keep it." },
  { title: "Load it in Chrome", body: "Open chrome://extensions, switch on Developer mode, press Load unpacked and pick the unzipped folder." },
  { title: "Pin Sumz", body: "Click the puzzle icon in the toolbar and pin Sumz so it's one click away." },
  { title: "Connect your account", body: "Open the panel, press Connect and approve it on the Sumz page that opens. Done." },
] as const;

const PERMISSIONS = [
  { name: "activeTab", why: "Lets Sumz read the tab you invoke it on, and only that tab, only at that moment." },
  { name: "scripting", why: "Runs the article reader (Mozilla Readability) in that tab to pull out the text." },
  { name: "sidePanel", why: "Shows Sumz beside the page instead of in a popup that closes when you click away." },
  { name: "contextMenus", why: "Adds Summarize with Sumz to the right-click menu." },
  { name: "storage", why: "Keeps the extension's key on this device so you stay connected." },
  { name: "sumz.roobi.dev", why: "The only site it can talk to: your Sumz account." },
] as const;

export default async function ExtensionPage() {
  const signedIn = Boolean(await getSession());
  return (
    <>
      <Nav signedIn={signedIn} />
      <main>
        <section className="relative isolate overflow-hidden px-4 pt-36 pb-16 sm:pt-44 sm:pb-24">
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[720px] bg-stars opacity-70 [[data-theme=light]_&]:hidden" />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[680px] bg-beams" />
          <Reveal className="mx-auto max-w-3xl text-center">
            <p className="inline-flex items-center gap-2 rounded-lg border border-border bg-foreground/[0.03] px-3 py-1.5 text-xs text-muted">
              <Puzzle className="size-3.5 text-brand" aria-hidden />
              Sumz for Chrome and Firefox
            </p>
            <h1 className="mt-6 font-display text-5xl leading-[1.05] font-bold tracking-tight text-balance sm:text-7xl">
              The gist of any page, <span className="text-gradient-brand">without leaving it.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg text-pretty text-muted">
              Open the Sumz side panel on the article you&apos;re reading and get three clear sentences, saved to your library.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <DownloadLink href={EXTENSION_DOWNLOADS.chrome} label="Download for Chrome" />
              <ButtonLink href="#install" variant="outline" size="lg" className="w-full sm:w-auto">
                How to install
              </ButtonLink>
            </div>
            <p className="mt-4 text-xs text-subtle">Free with your Sumz account · Works in Chrome, Edge, Brave and Arc</p>
          </Reveal>
          <Reveal delay={0.15} className="mt-16 sm:mt-20">
            <BrowserMock />
          </Reveal>
        </section>

        <section className="px-4 py-20 sm:py-28">
          <SectionHeading eyebrow="Features" title={<>Built for the tab <span className="text-gradient-brand">you&apos;re already in</span></>} />
          <div className="mx-auto mt-14 grid max-w-6xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, index) => (
              <Reveal key={feature.title} delay={(index % 3) * 0.08}>
                <div className="card-surface h-full rounded-3xl p-6 transition-colors hover:border-border-strong">
                  <span className="inline-flex rounded-2xl border border-border bg-surface-raised p-2.5 text-brand">
                    <feature.icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="mt-5 font-display text-lg font-bold">{feature.title}</h3>
                  <p className="mt-1.5 text-sm text-muted">{feature.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="install" className="scroll-mt-24 px-4 py-20 sm:py-28">
          <SectionHeading eyebrow="Install" title={<>Running in <span className="text-gradient-brand">two minutes</span></>} description="Sumz isn't in the Chrome Web Store yet, so you load it yourself. It's the same build we'll publish." />
          <ol className="mx-auto mt-14 grid max-w-6xl grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <li key={step.title} className="min-w-0">
                <Reveal delay={index * 0.08} className="card-surface h-full rounded-3xl p-6">
                  <span className="inline-flex size-9 items-center justify-center rounded-xl bg-brand/12 font-mono text-sm text-brand">0{index + 1}</span>
                  <h3 className="mt-5 font-display text-lg font-bold">{step.title}</h3>
                  <p className="mt-1.5 text-sm text-muted">{step.body}</p>
                </Reveal>
              </li>
            ))}
          </ol>
          <Reveal className="glow-card mx-auto mt-8 flex max-w-6xl flex-col items-start justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
            <div>
              <p className="font-semibold">Using Firefox?</p>
              <p className="mt-1 text-sm text-muted">
                Download the Firefox build, open <code className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-xs">about:debugging</code>, choose This Firefox → Load Temporary Add-on and pick the zip.
              </p>
            </div>
            <DownloadLink href={EXTENSION_DOWNLOADS.firefox} label="Firefox build" variant="outline" />
          </Reveal>
        </section>

        <section className="px-4 py-20 sm:py-28">
          <SectionHeading eyebrow="Permissions" title={<>Asks for as little <span className="text-gradient-brand">as possible</span></>} description="Every permission the extension requests, and what it's for." />
          <Reveal className="card-surface mx-auto mt-12 max-w-3xl overflow-hidden rounded-3xl">
            <dl className="divide-y divide-border">
              {PERMISSIONS.map((permission) => (
                <div key={permission.name} className="grid grid-cols-1 gap-1 px-6 py-4 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-6">
                  <dt>
                    <code className="font-mono text-sm text-brand">{permission.name}</code>
                  </dt>
                  <dd className="text-sm text-muted">{permission.why}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
          <p className="mt-6 text-center text-sm text-subtle">
            Read the full <Link href="/privacy" className="text-foreground underline underline-offset-4">privacy policy</Link>.
          </p>
        </section>

        <GlowCta
          title={
            <>
              Summarize your next tab <span className="text-gradient-brand">in one keystroke.</span>
            </>
          }
          body="You need a free Sumz account to connect the extension."
        >
          <DownloadLink href={EXTENSION_DOWNLOADS.chrome} label="Download for Chrome" />
          <ButtonLink href={signedIn ? "/app" : "/sign-up"} variant="outline" size="lg" className="w-full sm:w-auto">
            {signedIn ? "Open your library" : "Create a free account"}
          </ButtonLink>
        </GlowCta>
      </main>
      <Footer />
    </>
  );
}

function DownloadLink({ href, label, variant = "primary" }: { href: string; label: string; variant?: "primary" | "outline" }) {
  return (
    <a href={href} download className={buttonStyles(variant, variant === "primary" ? "lg" : "md", "w-full shrink-0 sm:w-auto")}>
      <Download className="size-5" aria-hidden />
      {label}
    </a>
  );
}
