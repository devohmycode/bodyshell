// A slider to pick a number between two bounds, by steps: a track filled up
// to the thumb, moved by pointer or arrow keys. After the SliderControl of the
// Bodyshell Vue template, on Base UI.
import { Slider as SliderPrimitive } from "@base-ui/react/slider";
import { cn } from "cn";

function Slider({
  value,
  onValueChange,
  min,
  max,
  step,
  label,
  disabled = false,
  className,
}: {
  readonly value: number;
  readonly onValueChange: (value: number) => void;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  /** Names the slider for a screen reader. */
  readonly label: string;
  readonly disabled?: boolean;
  readonly className?: string;
}) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      value={value}
      onValueChange={(next) => onValueChange(Array.isArray(next) ? (next[0] ?? min) : next)}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      className={cn("w-52 data-disabled:opacity-50", className)}
    >
      <SliderPrimitive.Control className="flex h-5 w-full touch-none items-center select-none">
        <SliderPrimitive.Track className="h-1 w-full rounded-full bg-muted">
          <SliderPrimitive.Indicator className="rounded-full bg-primary" />
          <SliderPrimitive.Thumb
            aria-label={label}
            className="size-4 rounded-full border-2 border-primary bg-background shadow-sm transition-shadow outline-none has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          />
        </SliderPrimitive.Track>
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  );
}

export { Slider };
