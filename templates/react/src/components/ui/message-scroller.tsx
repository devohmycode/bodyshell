// The transcript's box: it stays at the latest turn while an answer
// streams, lets go as soon as the reader scrolls up, and offers a button
// back to the end. After the Message Scroller of beUI (MIT).
import { cn } from "cn";
import { ArrowDownIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "./button.tsx";

function MessageScroller({
  children,
  announcement,
  followThreshold = 56,
  labels,
  className,
  contentClassName,
}: {
  readonly children: React.ReactNode;
  /** Supply a short stage summary instead of announcing every transcript change. */
  readonly announcement?: string;
  /** How far from the end, in pixels, still counts as reading the end. */
  readonly followThreshold?: number;
  readonly labels: {
    /** Names the transcript for a screen reader. */
    readonly transcript: string;
    /** The button back to the end. */
    readonly latest: string;
  };
  readonly className?: string;
  readonly contentClassName?: string;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  // Read by the observer between renders; mirrored in state for the button.
  const following = useRef(true);
  const followedTop = useRef<number | undefined>(undefined);
  // Where the view was at the last scroll seen.
  const lastTop = useRef(0);
  const [away, setAway] = useState(false);

  const toEnd = useCallback(() => {
    const box = viewport.current;
    if (box === null) return;
    // A smooth jump emits intermediate scroll events that detach a growing reply.
    box.scrollTo({ top: box.scrollHeight, behavior: "instant" });
    followedTop.current = box.scrollTop;
    lastTop.current = box.scrollTop;
  }, []);

  const onScroll = useCallback(() => {
    const box = viewport.current;
    if (box === null) return;
    // A queued scroll from our own jump can arrive after new text but before ResizeObserver.
    if (following.current && box.scrollTop === followedTop.current) return;
    followedTop.current = undefined;
    const fromEnd = box.scrollHeight - box.scrollTop - box.clientHeight;
    // Up from where the view was, and not pushed there by content that shrank: the reader left the end, even
    // when the thread overflows by less than the threshold. Once left, the view follows again at the very end,
    // or when the reader scrolls down near it.
    const leftEnd = box.scrollTop < lastTop.current && fromEnd > 1;
    const back = fromEnd <= 1 || (box.scrollTop > lastTop.current && fromEnd <= followThreshold);
    lastTop.current = box.scrollTop;
    const next = !leftEnd && (following.current ? fromEnd <= followThreshold : back);
    if (next === following.current) return;
    following.current = next;
    setAway(!next);
  }, [followThreshold]);

  // Content that grows keeps the end in view, while the reader is there.
  useEffect(() => {
    const inner = content.current;
    if (inner === null) return;
    toEnd();
    const observer = new ResizeObserver(() => {
      // The view moved and its scroll event has not arrived yet (a message brought into view, say): read
      // where the reader is before following.
      const box = viewport.current;
      if (following.current && box !== null && box.scrollTop !== lastTop.current) onScroll();
      if (following.current) toEnd();
    });
    observer.observe(inner);
    if (viewport.current) observer.observe(viewport.current);
    return () => observer.disconnect();
  }, [toEnd, onScroll]);

  return (
    <div data-slot="message-scroller" className={cn("relative flex min-h-0 flex-col", className)}>
      <div
        ref={viewport}
        onScroll={onScroll}
        onFocus={onScroll}
        // A box that scrolls must take the keyboard's focus to be scrolled by it.
        tabIndex={0}
        role="log"
        aria-label={labels.transcript}
        aria-live={announcement === undefined ? "polite" : "off"}
        aria-relevant="additions text"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-[inherit] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <div ref={content} className={cn("flex flex-col gap-4 p-4", contentClassName)}>
          {children}
        </div>
      </div>
      {announcement !== undefined && (
        <span role="status" aria-atomic="true" className="sr-only">
          {announcement}
        </span>
      )}
      {away && (
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={labels.latest}
          title={labels.latest}
          onClick={() => {
            following.current = true;
            setAway(false);
            toEnd();
            viewport.current?.focus({ preventScroll: true });
          }}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full shadow-[0_8px_24px_-8px_rgb(0_0_0/0.3)] duration-200 animate-in fade-in slide-in-from-bottom-2 dark:bg-popover"
        >
          <ArrowDownIcon />
        </Button>
      )}
    </div>
  );
}

export { MessageScroller };
