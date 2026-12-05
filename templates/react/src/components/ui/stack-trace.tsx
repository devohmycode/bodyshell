// A failure and where it happened: the kind of error and its message,
// then the calls that led to it, read from the raw trace. The calls made
// inside libraries are dimmed, so that the application's own stand out,
// and a place in a file can be opened. After the Stack Trace of
// shadcn/ui (MIT) and of AI Elements (Apache-2.0).
import { cn } from "cn";
import { CheckIcon, ChevronDownIcon, CircleAlertIcon, CopyIcon } from "lucide-react";

import { Button } from "./button.tsx";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.tsx";
import { useCopied } from "./lib/clipboard.ts";

interface StackFrame {
  /** The function, when the trace names it. */
  readonly fn?: string;
  readonly file?: string;
  readonly line?: number;
  readonly column?: number;
  /** A call made inside a library or the runtime. */
  readonly internal: boolean;
  readonly raw: string;
}

interface ParsedStack {
  readonly type?: string;
  readonly message: string;
  readonly frames: ReadonlyArray<StackFrame>;
}

interface StackTraceLabels {
  /** The fold's title: "6 appels". */
  readonly frames: (count: number) => string;
  readonly copy: string;
  readonly copied: string;
}

const PLACE = /^(.*?):(\d+)(?::(\d+))?$/;
const INTERNAL = /(^|[\\/])node_modules[\\/]|^node:|^internal[\\/]|<anonymous>/;

function frameOf(raw: string, fn: string | undefined, place: string): StackFrame {
  const at = PLACE.exec(place);
  const file = at?.[1] ?? place;
  return {
    raw,
    internal: INTERNAL.test(file),
    ...(fn === undefined || fn === "" ? {} : { fn }),
    ...(file === "" ? {} : { file }),
    ...(at?.[2] === undefined ? {} : { line: Number(at[2]) }),
    ...(at?.[3] === undefined ? {} : { column: Number(at[3]) }),
  };
}

/** Reads a trace as V8 and Firefox write them: a heading, then one call per line. */
function parseStack(trace: string): ParsedStack {
  const heading: Array<string> = [];
  const frames: Array<StackFrame> = [];
  for (const line of trace.split("\n")) {
    const raw = line.trim();
    if (raw === "") continue;
    const named = /^at\s+(.+?)\s+\((.+)\)$/.exec(raw);
    const bare = /^at\s+(.+)$/.exec(raw);
    const gecko = /^(.*)@(.+:\d+(?::\d+)?)$/.exec(raw);
    if (named !== null) frames.push(frameOf(raw, named[1], named[2] ?? ""));
    else if (bare !== null) frames.push(frameOf(raw, undefined, bare[1] ?? ""));
    else if (gecko !== null) frames.push(frameOf(raw, gecko[1], gecko[2] ?? ""));
    else if (frames.length === 0) heading.push(raw);
  }
  const text = heading.join("\n");
  const kind = /^([A-Za-z_$][\w$.]*(?:Error|Exception))(?::\s*|$)/.exec(text);
  return kind === null
    ? { message: text, frames }
    : { type: kind[1] ?? "", message: text.slice(kind[0].length), frames };
}

function StackTrace({
  trace,
  defaultOpen = true,
  onFrameClick,
  maxHeight = 240,
  labels,
  className,
}: {
  /** The trace as it was thrown: `error.stack`. */
  readonly trace: string;
  readonly defaultOpen?: boolean;
  /** Opens a call's place in its file; without it, the places are plain text. */
  readonly onFrameClick?: (frame: StackFrame) => void;
  /** Height, in pixels, from which the calls scroll. */
  readonly maxHeight?: number;
  readonly labels: StackTraceLabels;
  readonly className?: string;
}) {
  const [copied, copy] = useCopied();
  const { type, message, frames } = parseStack(trace);
  return (
    <Collapsible
      data-slot="stack-trace"
      defaultOpen={defaultOpen}
      className={cn("grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-xl border bg-card text-sm", className)}
    >
      <div className="flex items-start gap-2.5 bg-destructive/10 px-3 py-2.5 dark:bg-destructive/15">
        <CircleAlertIcon
          aria-hidden
          className="mt-0.5 size-4 shrink-0 text-[color-mix(in_oklch,var(--destructive),var(--foreground)_25%)]"
        />
        <p className="min-w-0 flex-1 font-mono text-xs leading-5 wrap-anywhere">
          {type !== undefined && (
            <span className="font-semibold text-[color-mix(in_oklch,var(--destructive),var(--foreground)_25%)]">
              {type}
              {message === "" ? "" : ": "}
            </span>
          )}
          {message}
        </p>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={copied ? labels.copied : labels.copy}
          title={copied ? labels.copied : labels.copy}
          onClick={() => copy(trace)}
          className="-mt-0.5 -mr-1 shrink-0 text-muted-foreground"
        >
          {copied ? <CheckIcon className="text-success" /> : <CopyIcon />}
        </Button>
      </div>
      {frames.length > 0 && (
        <>
          <CollapsibleTrigger className="group/trigger flex w-full items-center gap-1.5 border-t px-3 py-1.5 text-left text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset">
            <ChevronDownIcon
              aria-hidden
              className="size-3.5 shrink-0 transition-transform duration-200 group-data-panel-open/trigger:rotate-180"
            />
            {labels.frames(frames.length)}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ol
              // A box that scrolls must take the keyboard's focus to be scrolled by it.
              tabIndex={0}
              style={{ maxHeight }}
              className="grid grid-cols-[minmax(0,1fr)] overflow-auto border-t bg-muted/40 px-3 py-2 font-mono text-xs leading-5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
            >
              {frames.map((frame, index) => {
                const place =
                  frame.file === undefined
                    ? undefined
                    : [frame.file, frame.line, frame.column].filter((part) => part !== undefined).join(":");
                return (
                  <li
                    // The same call can come back in a trace: its rank tells them apart.
                    key={index}
                    data-slot="stack-frame"
                    data-internal={frame.internal ? "" : undefined}
                    className={cn("flex flex-wrap gap-x-2 wrap-anywhere", frame.internal && "text-muted-foreground")}
                  >
                    {frame.fn !== undefined && <span>{frame.fn}</span>}
                    {place !== undefined &&
                      (onFrameClick === undefined || frame.internal ? (
                        <span className="text-muted-foreground">{place}</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onFrameClick(frame)}
                          className="rounded-sm text-left text-muted-foreground underline decoration-dotted underline-offset-2 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                        >
                          {place}
                        </button>
                      ))}
                    {frame.fn === undefined && place === undefined && <span>{frame.raw}</span>}
                  </li>
                );
              })}
            </ol>
          </CollapsibleContent>
        </>
      )}
      <span role="status" className="sr-only">
        {copied ? labels.copied : ""}
      </span>
    </Collapsible>
  );
}

export { parseStack, type StackFrame, StackTrace, type StackTraceLabels };
