// How far something is: a bar, which runs from side to side while the end
// is unknown (`value` null), and a ring for a small place. After the
// progress marks of affectUI and beUI (MIT), the bar on Base UI.
import { Progress as ProgressPrimitive } from "@base-ui/react/progress";
import { cn } from "cn";

function Progress({
  className,
  children,
  ...props
}: ProgressPrimitive.Root.Props) {
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      className={cn("group/progress grid gap-1.5", className)}
      {...props}
    >
      {children}
      <ProgressPrimitive.Track
        data-slot="progress-track"
        className="relative h-1.5 w-full overflow-hidden rounded-full bg-muted"
      >
        <ProgressPrimitive.Indicator
          data-slot="progress-indicator"
          className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out data-indeterminate:w-2/5 data-indeterminate:animate-indeterminate"
        />
      </ProgressPrimitive.Track>
    </ProgressPrimitive.Root>
  );
}

function ProgressLabel({ className, ...props }: ProgressPrimitive.Label.Props) {
  return (
    <ProgressPrimitive.Label
      data-slot="progress-label"
      className={cn("text-sm font-medium", className)}
      {...props}
    />
  );
}

function ProgressValue({ className, ...props }: ProgressPrimitive.Value.Props) {
  return (
    <ProgressPrimitive.Value
      data-slot="progress-value"
      className={cn("text-sm text-muted-foreground tabular-nums", className)}
      {...props}
    />
  );
}

/**
 * A ring that fills with `value`, from 0 to 100; with `value` null, an arc
 * that turns. Drawn for the eye unless it is given a `label`: the text
 * beside it usually says the same.
 */
function ProgressRing({
  value,
  size = 16,
  strokeWidth = 2,
  label,
  className,
}: {
  readonly value: number | null;
  readonly size?: number;
  readonly strokeWidth?: number;
  readonly label?: string;
  readonly className?: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const share = value === null ? 0.28 : Math.min(Math.max(value, 0), 100) / 100;
  return (
    <svg
      data-slot="progress-ring"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      fill="none"
      {...(label === undefined
        ? { "aria-hidden": true }
        : {
            role: "progressbar",
            "aria-label": label,
            "aria-valuemin": 0,
            "aria-valuemax": 100,
            ...(value === null ? {} : { "aria-valuenow": Math.round(share * 100) }),
          })}
      className={cn("shrink-0 -rotate-90", value === null && "animate-spin", className)}
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        className="opacity-20"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - share}
        className="transition-[stroke-dashoffset] duration-500 ease-out"
      />
    </svg>
  );
}

export { Progress, ProgressLabel, ProgressRing, ProgressValue };
