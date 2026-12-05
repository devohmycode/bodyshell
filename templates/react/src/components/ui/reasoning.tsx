// The model's reasoning, folded under one line. While the reasoning
// streams the block is open and its title shimmers; once it ends the title
// says how long it took and the block folds by itself, unless the reader
// has opened or shut it. After the Reasoning of AI Elements (Apache-2.0)
// and of assistant-ui (MIT), on this folder's collapsible.
import { cn } from "cn";
import { BrainIcon, ChevronDownIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.tsx";
import { ShimmerText } from "./thinking-loader.tsx";

interface ReasoningLabels {
  /** The title while the reasoning streams: "Thinking". */
  readonly thinking: string;
  /** The title afterwards, with the seconds it took when they are known. */
  readonly done: (seconds: number | undefined) => string;
}

function Reasoning({
  streaming = false,
  duration,
  defaultOpen = false,
  autoClose = true,
  onOpenChange,
  labels,
  className,
  children,
}: {
  /** True while the reasoning is still being written. */
  readonly streaming?: boolean;
  /** The seconds it took; without it, the block times the stream itself. */
  readonly duration?: number;
  readonly defaultOpen?: boolean;
  /** Folds the block a moment after the stream ends. */
  readonly autoClose?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
  readonly labels: ReasoningLabels;
  readonly className?: string;
  /** The reasoning's text. */
  readonly children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen || streaming);
  // Once the reader has used the trigger, the block no longer moves by itself.
  const [touched, setTouched] = useState(false);
  const touchedRef = useRef(false);
  const [measured, setMeasured] = useState<number | undefined>(undefined);
  const [wasStreaming, setWasStreaming] = useState(streaming);
  const startedAt = useRef<number | null>(null);

  if (wasStreaming !== streaming) {
    setWasStreaming(streaming);
    if (streaming && !touched) setOpen(true);
  }

  useEffect(() => {
    if (streaming) {
      startedAt.current = performance.now();
      return undefined;
    }
    if (startedAt.current === null) return undefined;
    const seconds = Math.max(1, Math.round((performance.now() - startedAt.current) / 1000));
    startedAt.current = null;
    setMeasured(seconds);
    if (!autoClose || touchedRef.current) return undefined;
    const timer = window.setTimeout(() => {
      if (touchedRef.current) return;
      setOpen(false);
      onOpenChange?.(false);
    }, 900);
    return () => window.clearTimeout(timer);
    // Runs when the stream starts or ends only: the reader's later use of
    // the trigger must not start the timer again.
  }, [streaming]);

  const seconds = duration ?? measured;
  return (
    <Collapsible
      data-slot="reasoning"
      data-streaming={streaming ? "" : undefined}
      open={open}
      onOpenChange={(next) => {
        touchedRef.current = true;
        setTouched(true);
        setOpen(next);
        onOpenChange?.(next);
      }}
      className={cn("grid grid-cols-[minmax(0,1fr)] text-sm", className)}
    >
      <CollapsibleTrigger className="group/trigger flex w-fit max-w-full items-center gap-1.5 rounded-md py-0.5 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
        <BrainIcon aria-hidden className="size-3.5 shrink-0" />
        {streaming ? (
          <ShimmerText className="truncate">{labels.thinking}</ShimmerText>
        ) : (
          <span className="truncate tabular-nums">{labels.done(seconds)}</span>
        )}
        <ChevronDownIcon
          aria-hidden
          className="size-3.5 shrink-0 transition-transform duration-200 group-data-panel-open/trigger:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div
          data-slot="reasoning-content"
          aria-busy={streaming}
          className="mt-1.5 ml-[0.4rem] border-l pl-3.5 leading-relaxed wrap-anywhere whitespace-pre-wrap text-muted-foreground"
        >
          {children}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

export { Reasoning, type ReasoningLabels };
