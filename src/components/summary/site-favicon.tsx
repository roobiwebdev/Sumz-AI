import Image from "next/image";
import { cn } from "@/lib/cn";

const FAVICON_SIZE = 64;

/**
 * SOURCE OF TRUTH KEYWORDS: SiteFavicon, favicon, source site icon, domain icon
 * WHAT:  The favicon of an article's site, fetched from Google's public favicon service.
 * WHY:   A recognisable site icon makes the source obvious at a glance. No referrer is sent.
 * WHERE: src/app/s/[slug]/page.tsx, library summary card and rows. `className` replaces the default size.
 */
export function SiteFavicon({ host, className }: { host: string; className?: string }) {
  return (
    <Image
      src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=${FAVICON_SIZE}`}
      alt=""
      width={FAVICON_SIZE}
      height={FAVICON_SIZE}
      unoptimized
      referrerPolicy="no-referrer"
      className={cn("rounded-md bg-surface-raised", className ?? "size-5")}
    />
  );
}
