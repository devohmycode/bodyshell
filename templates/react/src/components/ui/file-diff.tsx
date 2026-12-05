// A change to a file: its name, how many lines came and went, and the lines
// themselves with their old and new numbers, added ones on a green ground
// and removed ones on a red one. After the File Diff of beUI (MIT), on this
// folder's collapsible.
import { cn } from "cn";
import { ChevronDownIcon, FileDiffIcon } from "lucide-react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.tsx";
import { ShimmerText } from "./thinking-loader.tsx";

interface DiffLine {
  readonly type: "added" | "removed" | "context";
  /** The line's number before the change; none for an added line. */
  readonly oldLine?: number;
  /** The line's number after the change; none for a removed line. */
  readonly newLine?: number;
  readonly content: string;
}

const SIGNS = { added: "+", removed: "−", context: "" } as const;

function FileDiff({
  file,
  lines,
  open,
  defaultOpen = true,
  onOpenChange,
  status = "complete",
  maxHeight = 260,
  labels,
  className,
}: {
  /** The file's path. */
  readonly file: string;
  readonly lines: ReadonlyArray<DiffLine>;
  readonly open?: boolean;
  readonly defaultOpen?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
  readonly status?: "complete" | "streaming";
  /** Height, in pixels, from which the lines scroll. */
  readonly maxHeight?: number;
  readonly labels: {
    /** The counts, said in full: "3 lines added". */
    readonly added: (count: number) => string;
    readonly removed: (count: number) => string;
    /** One line's kind, said before it to a screen reader. */
    readonly addedLine: string;
    readonly removedLine: string;
    /** What the header says while the change streams. */
    readonly writing: string;
  };
  readonly className?: string;
}) {
  const added = lines.filter((line) => line.type === "added").length;
  const removed = lines.filter((line) => line.type === "removed").length;

  return (
    <Collapsible
      data-slot="file-diff"
      data-status={status}
      {...(open === undefined ? { defaultOpen } : { open })}
      {...(onOpenChange === undefined ? {} : { onOpenChange })}
      className={cn("overflow-hidden rounded-xl border bg-card text-sm", className)}
    >
      <CollapsibleTrigger className="group/trigger flex w-full items-center gap-2 px-3 py-2 text-left outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset">
        <FileDiffIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate font-mono text-xs">{file}</span>
        {status === "streaming" && (
          <span className="shrink-0 text-xs">
            <ShimmerText>{labels.writing}</ShimmerText>
          </span>
        )}
        <span className="flex shrink-0 items-center gap-1.5 font-mono text-xs tabular-nums">
          <span className="text-[color-mix(in_oklch,var(--success),var(--foreground)_35%)]">
            <span aria-hidden>+{added}</span>
            <span className="sr-only">{labels.added(added)}</span>
          </span>
          <span className="text-destructive">
            <span aria-hidden>−{removed}</span>
            <span className="sr-only">{labels.removed(removed)}</span>
          </span>
        </span>
        <ChevronDownIcon
          aria-hidden
          className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 group-data-panel-open/trigger:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div
          // A box that scrolls must take the keyboard's focus to be scrolled by it.
          tabIndex={0}
          role="group"
          aria-label={file}
          style={{ maxHeight }}
          className="overflow-auto border-t py-1.5 font-mono text-xs leading-5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
        >
          <div className="grid w-max min-w-full">
            {lines.map((line, index) => (
              <div
                key={`${index}-${line.type}`}
                data-type={line.type}
                className="grid grid-cols-[2.25rem_2.25rem_1rem_minmax(0,1fr)] pr-3 data-[type=added]:bg-success/10 data-[type=removed]:bg-destructive/10"
              >
                <span aria-hidden className="pr-2 text-right text-muted-foreground/70 tabular-nums select-none">
                  {line.oldLine}
                </span>
                <span aria-hidden className="pr-2 text-right text-muted-foreground/70 tabular-nums select-none">
                  {line.newLine}
                </span>
                <span aria-hidden className="text-center text-muted-foreground select-none">
                  {SIGNS[line.type]}
                </span>
                <span className="whitespace-pre">
                  {line.type !== "context" && (
                    <span className="sr-only">
                      {line.type === "added" ? labels.addedLine : labels.removedLine}{" "}
                    </span>
                  )}
                  {line.content === "" ? " " : line.content}
                </span>
              </div>
            ))}
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

export { type DiffLine, FileDiff };
