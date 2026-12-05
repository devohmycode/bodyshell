// A point of the conversation that can be gone back to: a line across the
// thread with a bookmark, what the point holds, and a button that restores
// the work as it stood there. After the Checkpoint of AI Elements
// (Apache-2.0) and the Checkpoints of assistant-ui (MIT).
import { cn } from "cn";
import { BookmarkIcon, Undo2Icon } from "lucide-react";

import { Button } from "./button.tsx";

function Checkpoint({
  label,
  detail,
  onRestore,
  restoring = false,
  labels,
  className,
}: {
  /** What the point is: "Point de reprise". */
  readonly label: string;
  /** The quiet rest of the line: an hour, a count of files. */
  readonly detail?: string;
  /** Without it, the line only marks the point. */
  readonly onRestore?: () => void;
  /** True while the restoring is under way. */
  readonly restoring?: boolean;
  readonly labels: { readonly restore: string; readonly restoring: string };
  readonly className?: string;
}) {
  return (
    <div
      data-slot="checkpoint"
      className={cn("flex items-center gap-2 text-xs text-muted-foreground", className)}
    >
      <BookmarkIcon aria-hidden className="size-3.5 shrink-0" />
      <span className="min-w-0 truncate">
        <span className="font-medium">{label}</span>
        {detail !== undefined && <span className="tabular-nums"> · {detail}</span>}
      </span>
      <span aria-hidden className="h-px min-w-4 flex-1 bg-border" />
      {onRestore !== undefined && (
        <Button variant="ghost" size="xs" disabled={restoring} onClick={onRestore} className="shrink-0">
          <Undo2Icon data-icon="inline-start" />
          {restoring ? labels.restoring : labels.restore}
        </Button>
      )}
    </div>
  );
}

export { Checkpoint };
