// How far something is: a bar, which runs from side to side while the end
// is unknown (`indeterminate`), and a ring for a small place. After the
// progress marks of affectUI and beUI (MIT), the bar on Kobalte's Progress.
import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import * as ProgressPrimitive from "@kobalte/core/progress";
import { cn } from "cn";
import { type JSX, splitProps, type ValidComponent } from "solid-js";

export interface ProgressLabels {
  /** The share done, from 0 to 100, as the reader's language writes it. */
  readonly value: (percent: number) => string;
}

type ProgressProps<T extends ValidComponent = "div"> = ProgressPrimitive.ProgressRootProps<T> & {
  readonly class?: string | undefined;
  readonly children?: JSX.Element;
  readonly labels: ProgressLabels;
};

function Progress<T extends ValidComponent = "div">(props: PolymorphicProps<T, ProgressProps<T>>) {
  const [local, others] = splitProps(props as ProgressProps, ["class", "children", "labels"]);
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      class={cn("group/progress grid gap-1.5", local.class)}
      getValueLabel={({ value, min, max }) =>
        local.labels.value(Math.round(((value - min) / (max - min || 1)) * 100))
      }
      {...others}
    >
      {local.children}
      <ProgressPrimitive.Track
        data-slot="progress-track"
        class="relative h-1.5 w-full overflow-hidden rounded-full bg-muted"
      >
        <ProgressPrimitive.Fill
          data-slot="progress-indicator"
          class="h-full w-(--kb-progress-fill-width) rounded-full bg-primary transition-[width] duration-300 ease-out group-data-indeterminate/progress:w-2/5 group-data-indeterminate/progress:animate-indeterminate"
        />
      </ProgressPrimitive.Track>
    </ProgressPrimitive.Root>
  );
}

function ProgressLabel(props: { readonly class?: string; readonly children: JSX.Element }) {
  return (
    <ProgressPrimitive.Label
      data-slot="progress-label"
      class={cn("text-sm font-medium", props.class)}
    >
      {props.children}
    </ProgressPrimitive.Label>
  );
}

function ProgressValue(props: { readonly class?: string }) {
  return (
    <ProgressPrimitive.ValueLabel
      data-slot="progress-value"
      class={cn("text-sm text-muted-foreground tabular-nums", props.class)}
    />
  );
}

/**
 * A ring that fills with `value`, from 0 to 100; with `value` null, an arc
 * that turns. Drawn for the eye unless it is given a `label`: the text
 * beside it usually says the same.
 */
function ProgressRing(props: {
  readonly value: number | null;
  readonly size?: number;
  readonly strokeWidth?: number;
  readonly label?: string;
  readonly class?: string;
}) {
  const size = () => props.size ?? 16;
  const stroke = () => props.strokeWidth ?? 2;
  const radius = () => (size() - stroke()) / 2;
  const share = () => (props.value === null ? 0.28 : Math.min(Math.max(props.value, 0), 100) / 100);
  return (
    <svg
      data-slot="progress-ring"
      width={size()}
      height={size()}
      viewBox={`0 0 ${size()} ${size()}`}
      fill="none"
      aria-hidden={props.label === undefined ? "true" : undefined}
      role={props.label === undefined ? undefined : "progressbar"}
      aria-label={props.label}
      aria-valuemin={props.label === undefined ? undefined : 0}
      aria-valuemax={props.label === undefined ? undefined : 100}
      aria-valuenow={
        props.label === undefined || props.value === null ? undefined : Math.round(share() * 100)
      }
      class={cn("shrink-0 -rotate-90", props.value === null && "animate-spin", props.class)}
    >
      <circle
        cx={size() / 2}
        cy={size() / 2}
        r={radius()}
        stroke="currentColor"
        stroke-width={stroke()}
        class="opacity-20"
      />
      <circle
        cx={size() / 2}
        cy={size() / 2}
        r={radius()}
        stroke="currentColor"
        stroke-width={stroke()}
        stroke-linecap="round"
        pathLength={1}
        stroke-dasharray="1"
        stroke-dashoffset={1 - share()}
        class="transition-[stroke-dashoffset] duration-500 ease-out"
      />
    </svg>
  );
}

export { Progress, ProgressLabel, ProgressRing, ProgressValue };
