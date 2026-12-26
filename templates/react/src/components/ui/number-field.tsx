// A number field with its label: minus and plus buttons around the figure,
// bounds and a step, a number format (percent, currency…) and a hint under
// it. After the NumberField of the Bodyshell Vue template, on Base UI.
import { NumberField as NumberFieldPrimitive } from "@base-ui/react/number-field";
import { cn } from "cn";
import { MinusIcon, PlusIcon } from "lucide-react";
import { useId } from "react";

export interface NumberFieldLabels {
  readonly decrease: string;
  readonly increase: string;
}

const STEP =
  "grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors outline-none hover:not-data-disabled:bg-muted hover:not-data-disabled:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-disabled:opacity-50";

function NumberField({
  label,
  value,
  onValueChange,
  min,
  max,
  step,
  format,
  locale,
  hint,
  disabled = false,
  labels,
  className,
}: {
  readonly label: string;
  readonly value: number | null;
  readonly onValueChange: (value: number | null) => void;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  /** How the number is written, for instance `{ style: "percent" }`. */
  readonly format?: Intl.NumberFormatOptions;
  /** The language whose number format is used; the browser's by default. */
  readonly locale?: Intl.LocalesArgument;
  readonly hint?: string;
  readonly disabled?: boolean;
  readonly labels: NumberFieldLabels;
  readonly className?: string;
}) {
  const id = useId();
  const note = `${id}-note`;
  return (
    <div data-slot="number-field" className={cn("grid gap-1", className)}>
      <label htmlFor={id} className="text-sm font-medium wrap-anywhere">
        {label}
      </label>
      <NumberFieldPrimitive.Root
        id={id}
        value={value}
        onValueChange={(next) => onValueChange(next)}
        disabled={disabled}
        {...(min === undefined ? {} : { min })}
        {...(max === undefined ? {} : { max })}
        {...(step === undefined ? {} : { step })}
        {...(format === undefined ? {} : { format })}
        {...(locale === undefined ? {} : { locale })}
      >
        <NumberFieldPrimitive.Group className="flex h-8 w-40 items-center gap-0.5 rounded-lg border border-input px-0.5 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 data-disabled:opacity-50 dark:bg-foreground/4">
          <NumberFieldPrimitive.Decrement className={STEP} aria-label={labels.decrease}>
            <MinusIcon className="size-3.5" />
          </NumberFieldPrimitive.Decrement>
          <NumberFieldPrimitive.Input
            className="h-full min-w-0 flex-1 bg-transparent text-center text-sm tabular-nums outline-none"
            {...(hint === undefined ? {} : { "aria-describedby": note })}
          />
          <NumberFieldPrimitive.Increment className={STEP} aria-label={labels.increase}>
            <PlusIcon className="size-3.5" />
          </NumberFieldPrimitive.Increment>
        </NumberFieldPrimitive.Group>
      </NumberFieldPrimitive.Root>
      {hint === undefined ? null : (
        <p id={note} className="text-xs wrap-anywhere text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

export { NumberField };
