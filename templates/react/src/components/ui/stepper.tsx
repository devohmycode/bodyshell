// The steps of a task in order: numbered markers joined by lines, each with a
// title and a line of detail, and a check on the steps done. Horizontal or
// vertical; by default one cannot jump past the next step. A screen reader
// hears the step reached. After the AppStepper of the Bodyshell Vue template.
import { cn } from "cn";
import { CheckIcon } from "lucide-react";

export interface StepEntry {
  readonly title: string;
  readonly description?: string;
}

export interface StepperLabels {
  /** Said when the step changes. */
  readonly announce: (current: number, total: number) => string;
}

function Stepper({
  steps,
  value,
  onValueChange,
  label,
  linear = true,
  orientation = "horizontal",
  labels,
  className,
}: {
  readonly steps: ReadonlyArray<StepEntry>;
  /** The step in progress, counted from 1. */
  readonly value: number;
  readonly onValueChange: (value: number) => void;
  /** Names the steps for a screen reader. */
  readonly label: string;
  /** Steps are taken in order: one cannot jump past the next one. */
  readonly linear?: boolean;
  readonly orientation?: "horizontal" | "vertical";
  readonly labels: StepperLabels;
  readonly className?: string;
}) {
  const vertical = orientation === "vertical";
  return (
    <div data-slot="stepper" role="group" aria-label={label} className={className}>
      <ol className={cn("flex", vertical ? "flex-col" : "items-start")}>
        {steps.map((step, index) => {
          const number = index + 1;
          const state = number < value ? "completed" : number === value ? "active" : "inactive";
          return (
            <li
              key={index}
              data-state={state}
              className={cn("relative flex", vertical ? "pb-6 last:pb-0" : "flex-1 justify-center")}
            >
              <button
                type="button"
                disabled={linear && number > value + 1}
                aria-current={state === "active" ? "step" : undefined}
                onClick={() => onValueChange(number)}
                className={cn(
                  "z-10 flex gap-3 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed",
                  vertical ? "items-start text-left" : "flex-col items-center px-2 text-center",
                )}
              >
                <span
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-full border bg-background text-xs font-medium tabular-nums transition-colors",
                    state === "completed" && "border-primary bg-primary text-primary-foreground",
                    state === "active" && "border-primary text-primary ring-3 ring-primary/20",
                    state === "inactive" && "border-border text-muted-foreground",
                  )}
                >
                  {state === "completed" ? <CheckIcon aria-hidden strokeWidth={3} className="size-3.5" /> : number}
                </span>
                <span className="grid gap-0.5">
                  <span className={cn("text-sm font-medium", state === "inactive" && "text-muted-foreground")}>
                    {step.title}
                  </span>
                  {step.description === undefined ? null : (
                    <span className="text-xs text-muted-foreground">{step.description}</span>
                  )}
                </span>
              </button>
              {index < steps.length - 1 ? (
                <span
                  aria-hidden
                  className={cn(
                    "absolute",
                    vertical
                      ? "top-8 bottom-1 left-3.5 w-px"
                      : "top-3.5 right-[calc(-50%+1rem)] left-[calc(50%+1rem)] h-px",
                    number < value ? "bg-primary" : "bg-border",
                  )}
                />
              ) : null}
            </li>
          );
        })}
      </ol>
      <p aria-live="polite" className="sr-only">
        {labels.announce(value, steps.length)}
      </p>
    </div>
  );
}

export { Stepper };
