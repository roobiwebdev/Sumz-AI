import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/ui/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-hidden px-4">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-stars opacity-70" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[640px] bg-beams" />
      <div aria-hidden className="horizon pointer-events-none absolute top-[55%] left-1/2 -z-10 h-[700px] w-[900px] -translate-x-1/2 sm:top-[52%] sm:h-[1400px] sm:w-[2000px]" />
      <header className="mx-auto mt-4 w-full max-w-5xl">
        <div className="glass flex items-center justify-between gap-4 rounded-2xl py-2.5 pr-3 pl-4">
          <Logo />
          <Link href="/" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-muted transition-colors hover:text-foreground">
            <ArrowLeft aria-hidden className="size-4" />
            Back home
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center py-12">{children}</main>
    </div>
  );
}
