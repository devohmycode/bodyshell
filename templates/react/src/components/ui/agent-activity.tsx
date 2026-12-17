// What an agent did on the way to its answer, as one quiet log: thoughts,
// searches, files read, tools called. Its header shimmers while the agent
// works, then the log folds to one line such as "Thought for 4 s". After
// the Agent Activity of beUI (MIT), on this folder's collapsible.
import { cn } from "cn";
import { BrainIcon, ChevronDownIcon, FileTextIcon, PencilIcon, SearchIcon, WrenchIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.tsx";
import { ShimmerText } from "./thinking-loader.tsx";

type ActivityKind = "thought" | "search" | "read" | "tool" | "edit";

interface ActivityItem {
  readonly id: string;
  /** Picks the row's sign. Default: a thought. */
  readonly kind?: ActivityKind;
  readonly title: React.ReactNode;
  /** A second, quiet line: a query, a file's path, a result. */
  readonly detail?: React.ReactNode;
}

const SIGNS = {
  thought: BrainIcon,
  search: SearchIcon,
  read: FileTextIcon,
  tool: WrenchIcon,
  edit: PencilIcon,
} as const;

function AgentActivity({
  items,
  status,
  duration,
  open,
  defaultOpen,
  onOpenChange,
  collapseOnComplete = true,
  maxHeight = 208,
  toolbar,
  labels,
  className,
}: {
  readonly items: ReadonlyArray<ActivityItem>;
  readonly status: "working" | "complete";
  /** Seconds the work took, for the folded line. */
  readonly duration?: number;
  readonly open?: boolean;
  /** Default: open while the agent works. */
  readonly defaultOpen?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
  /** Folds the log when the work is done. */
  readonly collapseOnComplete?: boolean;
  /** Height, in pixels, from which the log scrolls. */
  readonly maxHeight?: number;
  /** Controls that remain in reach as the rows scroll. */
  readonly toolbar?: React.ReactNode;
  readonly labels: {
    readonly working: string;
    readonly done: (seconds: number | undefined) => string;
  };
  readonly className?: string;
}) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen ?? status === "working");
  const isOpen = open ?? ownOpen;
  const list = useRef<HTMLOListElement>(null);

  const change = (next: boolean) => {
    if (open === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };

  // The log folds once, when the work ends; the reader may open it again.
  const before = useRef(status);
  useEffect(() => {
    if (before.current === status) return;
    before.current = status;
    if (status === "complete" && collapseOnComplete) change(false);
    if (status === "working") {
      following.current = true;
      change(true);
    }
  });

  // While it works, the newest row stays in view, unless the reader has scrolled up to an older one.
  // Scrolling back to the end follows again.
  const following = useRef(true);
  const onScroll = () => {
    const element = list.current;
    if (element !== null) following.current = element.scrollHeight - element.scrollTop - element.clientHeight <= 24;
  };
  const count = items.length;
  useEffect(() => {
    if (status !== "working" || count === 0 || !following.current) return;
    const element = list.current;
    if (element !== null) element.scrollTop = element.scrollHeight;
  }, [status, count]);

  return (
    <Collapsible
      data-slot="agent-activity"
      data-status={status}
      open={isOpen}
      onOpenChange={change}
      className={cn("grid grid-cols-[minmax(0,1fr)]", className)}
    >
      <CollapsibleTrigger className="group/trigger flex w-fit max-w-full items-center gap-1.5 rounded-md py-0.5 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
        <BrainIcon aria-hidden className="size-3.5 shrink-0" />
        <span className="min-w-0 truncate tabular-nums">
          {status === "working" ? <ShimmerText>{labels.working}</ShimmerText> : labels.done(duration)}
        </span>
        <ChevronDownIcon
          aria-hidden
          className="size-3.5 shrink-0 transition-transform duration-200 group-data-panel-open/trigger:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        {toolbar}
        <ol
          ref={list}
          onScroll={onScroll}
          style={{ maxHeight }}
          className="mt-1.5 grid grid-cols-[minmax(0,1fr)] gap-2.5 overflow-y-auto py-1 text-sm"
        >
          {items.map((item) => {
            const Sign = SIGNS[item.kind ?? "thought"];
            return (
              // Each row draws the line down to the next one's sign.
              <li
                key={item.id}
                className="relative grid animate-rise gap-0.5 pl-6 before:absolute before:top-5 before:-bottom-2.5 before:left-[0.47rem] before:w-px before:bg-border last:before:hidden"
              >
                <span
                  aria-hidden
                  className="absolute top-0.5 left-0 grid size-4 place-items-center text-muted-foreground"
                >
                  <Sign className="size-3.5" />
                </span>
                <span className="leading-5">{item.title}</span>
                {item.detail !== undefined && (
                  <div className="min-w-0 text-xs leading-4 text-muted-foreground">{item.detail}</div>
                )}
              </li>
            );
          })}
        </ol>
      </CollapsibleContent>
    </Collapsible>
  );
}

export { type ActivityItem, type ActivityKind, AgentActivity };
