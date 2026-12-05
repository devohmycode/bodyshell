// A tool call in one line: the tool's name, what it does, how it went and
// how long it took. The line folds open to the arguments and the result,
// with a copy button, and to the error with a retry. A group sums up
// several calls. After the Tool Call Card of affectUI and the Tool Result
// of beUI (MIT), on this folder's collapsible.
import { cn } from "cn";
import {
  BanIcon,
  CheckIcon,
  ChevronDownIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  CopyIcon,
  LoaderIcon,
  RotateCwIcon,
  WrenchIcon,
} from "lucide-react";

import { Button } from "./button.tsx";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.tsx";
import { useCopied } from "./lib/clipboard.ts";

type ToolCallStatus = "running" | "success" | "error" | "cancelled";

function StatusSign({ status }: { readonly status: ToolCallStatus }) {
  if (status === "running") {
    return <LoaderIcon aria-hidden className="size-3.5 animate-spin text-muted-foreground" />;
  }
  if (status === "success") {
    return (
      <CircleCheckIcon aria-hidden className="size-3.5 text-success duration-200 animate-in zoom-in-50" />
    );
  }
  if (status === "error") {
    return (
      <CircleAlertIcon aria-hidden className="size-3.5 text-destructive duration-200 animate-in zoom-in-50" />
    );
  }
  return <BanIcon aria-hidden className="size-3.5 text-muted-foreground" />;
}

function ToolCall({
  name,
  summary,
  status = "running",
  duration,
  icon,
  open,
  defaultOpen = false,
  onOpenChange,
  labels,
  className,
  children,
}: {
  /** The tool's name, as the model calls it. */
  readonly name: string;
  /** What this call does, in a few words. */
  readonly summary?: React.ReactNode;
  readonly status?: ToolCallStatus;
  /** How long it took, written out: "1,5 s". */
  readonly duration?: string;
  /** Replaces the wrench. */
  readonly icon?: React.ReactNode;
  readonly open?: boolean;
  readonly defaultOpen?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
  /** How each state is said; an error's is written beside its sign. */
  readonly labels: { readonly status: Readonly<Record<ToolCallStatus, string>> };
  readonly className?: string;
  /** The folded part: sections, an error. */
  readonly children?: React.ReactNode;
}) {
  return (
    <Collapsible
      data-slot="tool-call"
      data-status={status}
      {...(open === undefined ? { defaultOpen } : { open })}
      {...(onOpenChange === undefined ? {} : { onOpenChange })}
      className={cn("overflow-hidden rounded-xl border bg-card text-sm", className)}
    >
      <CollapsibleTrigger className="group/trigger flex w-full items-center gap-2 px-3 py-2 text-left outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset">
        <span aria-hidden className="shrink-0 text-muted-foreground [&_svg]:size-3.5">
          {icon ?? <WrenchIcon />}
        </span>
        <span className="shrink-0 font-mono text-xs">{name}</span>
        <span className="min-w-0 flex-1 truncate text-muted-foreground">{summary}</span>
        <span className="flex shrink-0 items-center gap-1.5">
          <StatusSign status={status} />
          <span className={status === "error" ? "text-xs text-destructive" : "sr-only"}>
            {labels.status[status]}
          </span>
          {duration !== undefined && (
            <span className="text-xs text-muted-foreground tabular-nums">{duration}</span>
          )}
        </span>
        <ChevronDownIcon
          aria-hidden
          className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 group-data-panel-open/trigger:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 border-t p-3">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}

/** A titled part of an open call: its arguments, its result. */
function ToolCallSection({
  title,
  copyText,
  labels,
  maxHeight = 220,
  className,
  children,
}: {
  readonly title: string;
  /** What the copy button copies; without it, no button. */
  readonly copyText?: string;
  readonly labels: { readonly copy: string; readonly copied: string };
  /** Height, in pixels, from which the part scrolls. */
  readonly maxHeight?: number;
  readonly className?: string;
  readonly children: React.ReactNode;
}) {
  const [copied, copy] = useCopied();
  return (
    <section data-slot="tool-call-section" className={cn("grid grid-cols-[minmax(0,1fr)] gap-1.5", className)}>
      <div className="flex h-6 items-center justify-between gap-2">
        <h4 className="text-[0.7rem] font-medium tracking-wide text-muted-foreground uppercase">
          {title}
        </h4>
        {copyText !== undefined && (
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={copied ? labels.copied : labels.copy}
            title={copied ? labels.copied : labels.copy}
            onClick={() => copy(copyText)}
            className="text-muted-foreground"
          >
            {copied ? <CheckIcon className="text-success" /> : <CopyIcon />}
          </Button>
        )}
      </div>
      <pre
        // A box that scrolls must take the keyboard's focus to be scrolled by it.
        tabIndex={0}
        style={{ maxHeight }}
        className="overflow-auto rounded-lg bg-muted/60 p-2.5 font-mono text-xs leading-5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {children}
      </pre>
      <span role="status" className="sr-only">
        {copied ? labels.copied : ""}
      </span>
    </section>
  );
}

/** Why a call failed, and a button to run it again. */
function ToolCallError({
  onRetry,
  labels,
  className,
  children,
}: {
  readonly onRetry?: () => void;
  readonly labels: { readonly retry: string };
  readonly className?: string;
  readonly children: React.ReactNode;
}) {
  return (
    <div
      data-slot="tool-call-error"
      role="alert"
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-lg bg-destructive/10 px-2.5 py-2 text-[color-mix(in_oklch,var(--destructive),var(--foreground)_25%)] dark:bg-destructive/20",
        className,
      )}
    >
      <CircleAlertIcon aria-hidden className="size-4 shrink-0" />
      <p className="min-w-0 flex-1 basis-40">{children}</p>
      {onRetry !== undefined && (
        <Button variant="outline" size="sm" onClick={onRetry} className="text-foreground">
          <RotateCwIcon data-icon="inline-start" />
          {labels.retry}
        </Button>
      )}
    </div>
  );
}

/** Several calls under one line that sums them up: "2 tools · 1 failed · 2.7 s". */
function ToolCallGroup({
  title,
  meta,
  defaultOpen = true,
  className,
  children,
}: {
  readonly title: React.ReactNode;
  /** The quiet rest of the line: failures, total time. */
  readonly meta?: React.ReactNode;
  readonly defaultOpen?: boolean;
  readonly className?: string;
  readonly children: React.ReactNode;
}) {
  return (
    <Collapsible
      data-slot="tool-call-group"
      defaultOpen={defaultOpen}
      className={cn("grid grid-cols-[minmax(0,1fr)]", className)}
    >
      <CollapsibleTrigger className="group/trigger flex w-fit max-w-full items-center gap-1.5 rounded-md py-0.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <WrenchIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        <span className="font-medium">{title}</span>
        {meta !== undefined && (
          <span className="min-w-0 truncate text-muted-foreground tabular-nums">{meta}</span>
        )}
        <ChevronDownIcon
          aria-hidden
          className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 group-data-panel-open/trigger:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-1.5 pt-2">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}

export { ToolCall, ToolCallError, ToolCallGroup, ToolCallSection, type ToolCallStatus };
