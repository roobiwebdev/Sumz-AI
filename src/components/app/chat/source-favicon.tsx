"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { hostnameOf } from "@/lib/chat";

/**
 * SOURCE OF TRUTH KEYWORDS: SourceFavicon, site icon, favicon, source monogram, citation icon
 * WHAT:  The cited site's own /favicon.ico, falling back to the host's first letter when it fails to load.
 * WHY:   A recognisable icon makes a source list scannable. The icon comes from the article's own site
 *        (never a third-party favicon service), so no other company learns what the user reads.
 * WHERE: src/components/app/chat/sources.tsx.
 */
export function SourceFavicon({ url, className }: { url: string; className?: string }) {
  const host = hostnameOf(url);
  const [failed, setFailed] = useState(false);
  const origin = originOf(url);
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-surface-raised text-[10px] font-bold text-muted uppercase",
        className,
      )}
    >
      {failed || !origin ? (
        host.charAt(0)
      ) : (
        <Image src={`${origin}/favicon.ico`} alt="" width={16} height={16} unoptimized className="size-3.5" onError={() => setFailed(true)} />
      )}
    </span>
  );
}

function originOf(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.origin : null;
  } catch {
    return null;
  }
}
