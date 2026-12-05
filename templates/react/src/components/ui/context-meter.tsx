// How full the model's context is: a small ring and a percentage, which
// open onto what fills it, part by part, and a button to compact it. The
// ring warns as the limit nears. After the Context Meter of beUI (MIT), on
// this folder's popover.
import { cn } from "cn";
import { Minimize2Icon } from "lucide-react";

import { Button } from "./button.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";
import { ProgressRing } from "./progress.tsx";
import { Spinner } from "./spinner.tsx";

interface ContextSegment {
  readonly key: string;
  readonly label: string;
  readonly tokens: number;
}

// Written out in full: Tailwind reads class names from the source.
const FILLS = [
  "bg-chart-1",
  "bg-chart-2",
  "bg-chart-3",
  "bg-chart-4",
  "bg-chart-5",
  "bg-chart-6",
  "bg-chart-7",
] as const;

const compact = new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 });

function ContextMeter({
  segments,
  limit,
  warnAt = 0.8,
  dangerAt = 0.95,
  onCompact,
  compacting = false,
  formatTokens = (tokens) => compact.format(tokens),
  labels,
  className,
}: {
  /** What fills the context, part by part. */
  readonly segments: ReadonlyArray<ContextSegment>;
  /** The context's size, in tokens. */
  readonly limit: number;
  /** Shares of the limit from which the ring warns, then alarms. */
  readonly warnAt?: number;
  readonly dangerAt?: number;
  /** Without it, there is no button to compact. */
  readonly onCompact?: () => void;
  readonly compacting?: boolean;
  readonly formatTokens?: (tokens: number) => string;
  readonly labels: {
    readonly title: string;
    /** The button's name: "Context 62 % full". */
    readonly used: (percent: number) => string;
    readonly free: string;
    readonly compact: string;
    readonly compacting: string;
  };
  readonly className?: string;
}) {
  const used = segments.reduce((sum, segment) => sum + segment.tokens, 0);
  const share = limit > 0 ? Math.min(used / limit, 1) : 0;
  const percent = Math.round(share * 100);
  const tone = share >= dangerAt ? "danger" : share >= warnAt ? "warn" : "calm";

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            data-slot="context-meter"
            data-tone={tone}
            aria-label={labels.used(percent)}
            className={cn("rounded-full tabular-nums", className)}
          />
        }
      >
        <ProgressRing
          value={percent}
          size={14}
          className={cn(
            tone === "danger" && "text-destructive",
            tone === "warn" && "text-warning",
            tone === "calm" && "text-primary",
          )}
        />
        {percent} %
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 gap-3 p-3">
        <div className="flex items-baseline justify-between gap-2">
          <h4 className="font-medium">{labels.title}</h4>
          <p className="text-xs text-muted-foreground tabular-nums">
            {formatTokens(used)} / {formatTokens(limit)}
          </p>
        </div>
        <div aria-hidden className="flex h-1.5 gap-px overflow-hidden rounded-full bg-muted">
          {segments.map((segment, index) => (
            <span
              key={segment.key}
              style={{ width: `${limit > 0 ? (segment.tokens / limit) * 100 : 0}%` }}
              className={cn("h-full transition-[width] duration-300", FILLS[index % FILLS.length])}
            />
          ))}
        </div>
        <ul className="grid gap-1.5 text-sm">
          {segments.map((segment, index) => (
            <li key={segment.key} className="flex items-center gap-2">
              <span
                aria-hidden
                className={cn("size-2 shrink-0 rounded-full", FILLS[index % FILLS.length])}
              />
              <span className="min-w-0 flex-1 truncate">{segment.label}</span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {formatTokens(segment.tokens)}
              </span>
            </li>
          ))}
          <li className="flex items-center gap-2 text-muted-foreground">
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-muted ring-1 ring-border" />
            <span className="min-w-0 flex-1 truncate">{labels.free}</span>
            <span className="text-xs tabular-nums">{formatTokens(Math.max(limit - used, 0))}</span>
          </li>
        </ul>
        {onCompact !== undefined && (
          <Button variant="outline" size="sm" disabled={compacting} onClick={onCompact}>
            {compacting ? (
              <Spinner data-icon="inline-start" labels={{ loading: labels.compacting }} />
            ) : (
              <Minimize2Icon data-icon="inline-start" />
            )}
            {compacting ? labels.compacting : labels.compact}
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}

export { ContextMeter, type ContextSegment };
