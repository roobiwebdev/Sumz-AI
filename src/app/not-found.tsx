import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";

export default function NotFound() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 text-center">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-stars opacity-60 [[data-theme=light]_&]:hidden" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-beams" />
      <div
        aria-hidden
        className="pointer-events-none absolute top-[74%] left-1/2 -z-10 aspect-square w-[max(640px,110vw)] -translate-x-1/2 rounded-full bg-background shadow-[0_-2px_0_0_color-mix(in_oklab,var(--color-brand-soft)_85%,transparent),0_-30px_110px_6px_color-mix(in_oklab,var(--color-brand-strong)_40%,transparent)] [[data-theme=light]_&]:opacity-60"
      />
      <Logo />
      <p className="mt-10 font-display text-8xl font-bold tracking-tight text-gradient-brand">404</p>
      <h1 className="mt-4 font-display text-2xl font-bold tracking-tight">This page doesn&apos;t exist</h1>
      <p className="mt-2 text-muted">The link may be broken, or the page may have moved.</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <ButtonLink href="/" size="lg">
          Back home
        </ButtonLink>
        <ButtonLink href="/app" variant="outline" size="lg">
          Open your library
        </ButtonLink>
      </div>
    </main>
  );
}
