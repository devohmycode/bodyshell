// A reply that was asked again has several versions: two arrows step
// through them, around the place of the one in view ("2 / 3"). Nothing is
// drawn while there is a single version. After the Message branches of
// assistant-ui (MIT) and the Branch of AI Elements (Apache-2.0).
import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "./button.tsx";

interface MessageBranchesLabels {
  readonly previous: string;
  readonly next: string;
  /** Where the reader is, in a sentence: "Version 2 sur 3". */
  readonly position: (current: number, total: number) => string;
}

function MessageBranches({
  index,
  count,
  onIndexChange,
  labels,
  className,
}: {
  /** The version in view, counted from 0. */
  readonly index: number;
  readonly count: number;
  readonly onIndexChange: (index: number) => void;
  readonly labels: MessageBranchesLabels;
  readonly className?: string;
}) {
  if (count <= 1) return null;
  const current = Math.min(Math.max(index, 0), count - 1);
  return (
    <div
      data-slot="message-branches"
      role="group"
      aria-label={labels.position(current + 1, count)}
      className={cn("inline-flex items-center text-xs text-muted-foreground", className)}
    >
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={labels.previous}
        title={labels.previous}
        disabled={current === 0}
        onClick={() => onIndexChange(current - 1)}
      >
        <ChevronLeftIcon />
      </Button>
      <span aria-hidden className="min-w-8 text-center tabular-nums">
        {current + 1} / {count}
      </span>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={labels.next}
        title={labels.next}
        disabled={current === count - 1}
        onClick={() => onIndexChange(current + 1)}
      >
        <ChevronRightIcon />
      </Button>
      <span role="status" className="sr-only">
        {labels.position(current + 1, count)}
      </span>
    </div>
  );
}

export { MessageBranches, type MessageBranchesLabels };
