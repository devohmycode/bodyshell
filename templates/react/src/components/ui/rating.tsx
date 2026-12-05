// A row of stars to rate with, five by default, by pointer or arrow keys; the
// stars up to the one pointed at light up. Choosing the current rating again
// clears it (with `clearable`). After the RatingControl of the Bodyshell Vue
// template, on Base UI.
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import { StarIcon } from "lucide-react";
import { useState } from "react";

export interface RatingLabels {
  /** Names each star: its value and the most there is. */
  readonly value: (step: number, max: number) => string;
}

function Rating({
  label,
  value,
  onValueChange,
  max = 5,
  clearable = false,
  disabled = false,
  labels,
  className,
}: {
  readonly label: string;
  /** The rating, from 1 to `max`; 0 when none is given. */
  readonly value: number;
  readonly onValueChange: (value: number) => void;
  /** How many stars there are. */
  readonly max?: number;
  /** Choosing the current rating again clears it. */
  readonly clearable?: boolean;
  readonly disabled?: boolean;
  readonly labels: RatingLabels;
  readonly className?: string;
}) {
  const [pointed, setPointed] = useState<number | null>(null);
  const shown = disabled ? value : (pointed ?? value);
  return (
    <RadioGroup
      data-slot="rating"
      aria-label={label}
      value={value > 0 ? value : null}
      onValueChange={(next) => onValueChange(Number(next))}
      disabled={disabled}
      onPointerLeave={() => setPointed(null)}
      className={cn("inline-flex w-fit items-center gap-0.5", className)}
    >
      {Array.from({ length: max }, (_, index) => {
        const step = index + 1;
        const lit = step <= shown;
        return (
          <Radio.Root
            key={step}
            value={step}
            aria-label={labels.value(step, max)}
            onPointerEnter={() => setPointed(step)}
            onClick={() => {
              if (clearable && step === value) onValueChange(0);
            }}
            className={cn(
              "rounded-sm p-0.5 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-disabled:opacity-50",
              lit ? "text-warning" : "text-muted-foreground/60",
            )}
          >
            <StarIcon className={cn("size-5", lit && "fill-current")} aria-hidden />
          </Radio.Root>
        );
      })}
    </RadioGroup>
  );
}

export { Rating };
