// The transcript's box: it stays at the latest turn while an answer
// streams, lets go as soon as the reader scrolls up, and offers a button
// back to the end. After the Message Scroller of beUI (MIT).
import { cn } from "cn";
import { ArrowDownIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "./button.tsx";

function MessageScroller({
  children,
  followThreshold = 56,
  labels,
  className,
  contentClassName,
}: {
  readonly children: React.ReactNode;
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
  const [away, setAway] = useState(false);

  const toEnd = useCallback((smooth: boolean) => {
    const box = viewport.current;
    if (box === null) return;
    box.scrollTo({ top: box.scrollHeight, behavior: smooth ? "smooth" : "instant" });
  }, []);

  const onScroll = () => {
    const box = viewport.current;
    if (box === null) return;
    const fromEnd = box.scrollHeight - box.scrollTop - box.clientHeight;
    const next = fromEnd <= followThreshold;
    if (next === following.current) return;
    following.current = next;
    setAway(!next);
  };

  // Content that grows keeps the end in view, while the reader is there.
  useEffect(() => {
    const inner = content.current;
    if (inner === null) return;
    toEnd(false);
    const observer = new ResizeObserver(() => {
      if (following.current) toEnd(false);
    });
    observer.observe(inner);
    return () => observer.disconnect();
  }, [toEnd]);

  return (
    <div data-slot="message-scroller" className={cn("relative flex min-h-0 flex-col", className)}>
      <div
        ref={viewport}
        onScroll={onScroll}
        // A box that scrolls must take the keyboard's focus to be scrolled by it.
        tabIndex={0}
        role="log"
        aria-label={labels.transcript}
        aria-live="polite"
        aria-relevant="additions text"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-[inherit] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <div ref={content} className={cn("flex flex-col gap-4 p-4", contentClassName)}>
          {children}
        </div>
      </div>
      {away && (
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={labels.latest}
          title={labels.latest}
          onClick={() => {
            following.current = true;
            setAway(false);
            toEnd(true);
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
