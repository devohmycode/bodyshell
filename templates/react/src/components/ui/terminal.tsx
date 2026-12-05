// A command the agent runs and what it prints: the output arrives line by
// line with its colours, the view follows it while the reader stays at the
// bottom, and the heading ends on the exit code. After the Terminal of
// AI Elements (Apache-2.0) and the Terminal block of assistant-ui (MIT).
import { cn } from "cn";
import { CheckIcon, CopyIcon, LoaderIcon, TerminalIcon, Trash2Icon } from "lucide-react";
import { useEffect, useRef } from "react";

import { Button } from "./button.tsx";
import { type AnsiColor, parseAnsi, stripAnsi } from "./lib/ansi.ts";
import { useCopied } from "./lib/clipboard.ts";

type TerminalStatus = "running" | "success" | "error";

interface TerminalLabels {
  /** The heading when no title is given: "Terminal". */
  readonly title: string;
  readonly running: string;
  /** How the command ended: "Code de sortie 1". */
  readonly exit: (code: number) => string;
  readonly copy: string;
  readonly copied: string;
  readonly clear: string;
}

// The terminal's colours lean on the text's colour, so that they stay
// readable on the light surface as on the dark one.
const COLORS: Readonly<Record<AnsiColor, string>> = {
  red: "text-[color-mix(in_oklch,var(--destructive),var(--foreground)_25%)]",
  green: "text-[color-mix(in_oklch,var(--success),var(--foreground)_30%)]",
  yellow: "text-[color-mix(in_oklch,var(--warning),var(--foreground)_35%)]",
  blue: "text-[color-mix(in_oklch,oklch(0.62_0.17_255),var(--foreground)_30%)]",
  magenta: "text-[color-mix(in_oklch,oklch(0.62_0.19_325),var(--foreground)_30%)]",
  cyan: "text-[color-mix(in_oklch,oklch(0.68_0.11_200),var(--foreground)_35%)]",
  gray: "text-muted-foreground",
};

function Terminal({
  command,
  output,
  status = "running",
  exitCode,
  title,
  maxHeight = 280,
  onClear,
  labels,
  className,
}: {
  /** The command, shown after a prompt on the first line. */
  readonly command?: string;
  /** What the command printed so far, colour codes included. */
  readonly output: string;
  readonly status?: TerminalStatus;
  readonly exitCode?: number;
  readonly title?: string;
  /** Height, in pixels, from which the output scrolls. */
  readonly maxHeight?: number;
  /** Empties the output; without it, no button. */
  readonly onClear?: () => void;
  readonly labels: TerminalLabels;
  readonly className?: string;
}) {
  const [copied, copy] = useCopied();
  const view = useRef<HTMLPreElement>(null);
  // The view follows the output as long as the reader has not scrolled up.
  const following = useRef(true);

  useEffect(() => {
    const element = view.current;
    if (element !== null && following.current) element.scrollTop = element.scrollHeight;
  }, [output]);

  const code = exitCode ?? (status === "error" ? 1 : 0);
  return (
    <div
      data-slot="terminal"
      data-status={status}
      className={cn("grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-xl border bg-card text-sm", className)}
    >
      <div className="flex h-9 items-center gap-2 border-b px-3">
        <TerminalIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate text-xs font-medium">{title ?? labels.title}</span>
        <span role="status" className="flex shrink-0 items-center gap-1.5 text-xs tabular-nums">
          {status === "running" ? (
            <>
              <LoaderIcon aria-hidden className="size-3 animate-spin text-muted-foreground" />
              <span className="text-muted-foreground">{labels.running}</span>
            </>
          ) : (
            <span className={status === "error" ? COLORS.red : COLORS.green}>{labels.exit(code)}</span>
          )}
        </span>
        <span className="-mr-1.5 flex shrink-0 items-center text-muted-foreground">
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={copied ? labels.copied : labels.copy}
            title={copied ? labels.copied : labels.copy}
            onClick={() => copy(stripAnsi(output))}
          >
            {copied ? <CheckIcon className="text-success" /> : <CopyIcon />}
          </Button>
          {onClear !== undefined && (
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={labels.clear}
              title={labels.clear}
              onClick={onClear}
            >
              <Trash2Icon />
            </Button>
          )}
        </span>
      </div>
      <pre
        ref={view}
        // A box that scrolls must take the keyboard's focus to be scrolled by it.
        tabIndex={0}
        onScroll={(event) => {
          const element = event.currentTarget;
          following.current = element.scrollHeight - element.scrollTop - element.clientHeight < 24;
        }}
        style={{ maxHeight }}
        className="overflow-auto bg-muted/40 px-3 py-2.5 font-mono text-xs leading-5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        {command !== undefined && (
          <span data-slot="terminal-command" className="block">
            <span aria-hidden className="text-muted-foreground select-none">
              ${" "}
            </span>
            <span className="font-semibold">{command}</span>
          </span>
        )}
        {parseAnsi(output).map((run, index) => (
          <span
            // The runs never move: only their tail grows.
            key={index}
            className={cn(
              run.color !== undefined && COLORS[run.color],
              run.bold === true && "font-semibold",
              run.dim === true && "opacity-70",
            )}
          >
            {run.text}
          </span>
        ))}
        {status === "running" && (
          <span
            aria-hidden
            className="ml-px inline-block h-3.5 w-1.5 translate-y-0.5 animate-pulse bg-foreground/70"
          />
        )}
      </pre>
      <span role="status" className="sr-only">
        {copied ? labels.copied : ""}
      </span>
    </div>
  );
}

export { Terminal, type TerminalLabels, type TerminalStatus };
