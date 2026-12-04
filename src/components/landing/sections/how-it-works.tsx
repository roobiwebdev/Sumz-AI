import { BookOpenCheck, ClipboardPaste, MessagesSquare } from "lucide-react";
import { Reveal, SectionHeading } from "../reveal";

const STEPS = [
  {
    icon: ClipboardPaste,
    title: "Paste a link",
    body: "Drop an article link into Sumz, or press Alt+Shift+S on the tab you're reading.",
  },
  {
    icon: BookOpenCheck,
    title: "Get three sentences",
    body: "Sumz reads only the article and hands back the main point, the key facts and why it matters.",
  },
  {
    icon: MessagesSquare,
    title: "Keep, share, ask",
    body: "Every summary is saved to your library. Share one with a link, or ask questions across all of them.",
  },
] as const;

/**
 * SOURCE OF TRUTH KEYWORDS: HowItWorks, three steps, paste a link, get the gist, keep share ask, onboarding
 * WHAT:  The three-step "How it works" row.
 * WHERE: src/app/page.tsx.
 */
export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-24 px-4 py-24 sm:py-32">
      <SectionHeading
        eyebrow="How it works"
        title={
          <>
            From link to gist in <span className="text-gradient-brand">three steps</span>
          </>
        }
      />
      <ol className="mx-auto mt-14 grid max-w-5xl grid-cols-1 gap-4 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title} className="min-w-0">
            <Reveal delay={index * 0.1} className="card-surface relative h-full overflow-hidden rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <span className="inline-flex size-10 items-center justify-center rounded-2xl border border-border bg-surface-raised text-brand">
                  <step.icon className="size-5" aria-hidden />
                </span>
                <span className="font-mono text-xs text-subtle">0{index + 1}</span>
              </div>
              <h3 className="mt-6 font-display text-xl font-bold tracking-tight">{step.title}</h3>
              <p className="mt-2 text-sm text-muted">{step.body}</p>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}
