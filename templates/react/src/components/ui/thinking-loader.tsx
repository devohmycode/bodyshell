// "The model is working", in one line: a spinner and a label under a
// sweeping light, which walks through phases (Thinking, Searching, …) and
// settles on a check and the time it took. After the Thinking Loader of
// affectUI and the loading states of beUI (MIT), in CSS.
import { cn } from "cn";
import { CheckIcon, LoaderIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** A text under a light that sweeps over it, for what is still going on. */
function ShimmerText({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="shimmer-text"
      className={cn(
        "animate-shimmer bg-[linear-gradient(100deg,var(--muted-foreground)_35%,var(--foreground)_50%,var(--muted-foreground)_65%)] bg-[length:200%_100%] bg-clip-text text-transparent forced-colors:bg-none forced-colors:text-[CanvasText]",
        className,
      )}
      {...props}
    />
  );
}

function ThinkingLoader({
  phases,
  interval = 2200,
  phase,
  loop = false,
  done = false,
  duration,
  variant = "pill",
  labels,
  className,
}: {
  /** What it says while it works, one after another. */
  readonly phases: ReadonlyArray<string>;
  /** Time on each phase, in milliseconds. */
  readonly interval?: number;
  /** A given phase instead of the timer's, from the stream's events. */
  readonly phase?: number;
  /** Starts over after the last phase instead of staying on it. */
  readonly loop?: boolean;
  /** Finished: a check, and the label `labels.done` gives. */
  readonly done?: boolean;
  /** Seconds it took, where they are known (a past turn); counted otherwise. */
  readonly duration?: number;
  /** A bordered capsule, or the sign and the label alone, as in a message. */
  readonly variant?: "pill" | "plain";
  readonly labels: { readonly done: (seconds: number) => string };
  readonly className?: string;
}) {
  const [step, setStep] = useState(0);
  const [counted, setCounted] = useState(1);
  const started = useRef(0);

  // The clock starts when the work does, and is read when it ends.
  useEffect(() => {
    if (done) {
      if (started.current > 0) {
        setCounted(Math.max(1, Math.round((Date.now() - started.current) / 1000)));
      }
      return;
    }
    started.current = Date.now();
    setStep(0);
  }, [done]);

  const count = phases.length;
  useEffect(() => {
    if (done || phase !== undefined || count < 2) return;
    const id = window.setInterval(
      () => setStep((at) => (at + 1 < count ? at + 1 : loop ? 0 : at)),
      Math.max(interval, 200),
    );
    return () => window.clearInterval(id);
  }, [done, phase, count, interval, loop]);

  const index = Math.min(Math.max(Math.floor(phase ?? step), 0), Math.max(count - 1, 0));
  const label = done ? labels.done(duration ?? counted) : (phases[index] ?? "");

  return (
    <span
      data-slot="thinking-loader"
      data-done={done || undefined}
      role="status"
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 text-sm",
        variant === "pill" && "rounded-full border bg-card py-1 pr-3 pl-2",
        className,
      )}
    >
      {done ? (
        <CheckIcon aria-hidden className="size-3.5 shrink-0 text-success animate-in zoom-in-50" />
      ) : (
        <LoaderIcon
          aria-hidden
          className="size-3.5 shrink-0 animate-spin text-muted-foreground [animation-duration:1.2s]"
        />
      )}
      <span
        key={label}
        className="min-w-0 truncate duration-200 animate-in fade-in slide-in-from-bottom-1"
      >
        {done ? <span className="text-muted-foreground">{label}</span> : <ShimmerText>{label}</ShimmerText>}
      </span>
    </span>
  );
}

export { ShimmerText, ThinkingLoader };
