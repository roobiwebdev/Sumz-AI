"use client";

import { useEffect, useRef } from "react";

const NEAR_BOTTOM_PX = 120;

/**
 * SOURCE OF TRUTH KEYWORDS: useStickToBottom, autoscroll, chat scroll, follow stream, scroll lock
 * WHAT:  Keeps a scroll container pinned to its end while its content grows, unless the reader scrolled up.
 * WHY:   Streaming text, source lists and cards all change height; a ResizeObserver catches every case
 *        without each component reporting it. Yanking someone down while they reread an earlier answer
 *        is worse than not scrolling, so scrolling up releases the pin.
 * WHERE: src/components/app/chat/chat-view.tsx (the ref goes on the scroll container, which has one child).
 */
export function useStickToBottom() {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = scrollRef.current;
    const content = container?.firstElementChild;
    if (!container || !content) return;
    let pinned = true;
    const onScroll = () => {
      pinned = container.scrollHeight - container.scrollTop - container.clientHeight < NEAR_BOTTOM_PX;
    };
    const follow = new ResizeObserver(() => {
      if (pinned) container.scrollTop = container.scrollHeight;
    });
    container.addEventListener("scroll", onScroll, { passive: true });
    follow.observe(content);
    container.scrollTop = container.scrollHeight;
    return () => {
      container.removeEventListener("scroll", onScroll);
      follow.disconnect();
    };
  }, []);

  return scrollRef;
}
