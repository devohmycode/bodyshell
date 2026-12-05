// A code typed one character per cell: six cells by default, digits only by
// default, the focus moving on as each is filled; pasting fills them all. With
// `mask`, what is typed is hidden. It tells when every cell is filled. After
// the PinInput of the Bodyshell Vue template, on Base UI.
import { OTPField } from "@base-ui/react/otp-field";
import { cn } from "cn";

export interface PinInputLabels {
  /** Names each cell: the field's label, the cell's place and the number of cells. */
  readonly character: (label: string, index: number, length: number) => string;
}

function PinInput({
  label,
  value,
  onValueChange,
  onComplete,
  length = 6,
  numeric = true,
  mask = false,
  disabled = false,
  labels,
  className,
}: {
  readonly label: string;
  /** The characters typed so far, as one text. */
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  /** Every cell is filled. */
  readonly onComplete?: (value: string) => void;
  readonly length?: number;
  /** Accepts digits only. */
  readonly numeric?: boolean;
  /** Hides what is typed, like a password. */
  readonly mask?: boolean;
  readonly disabled?: boolean;
  readonly labels: PinInputLabels;
  readonly className?: string;
}) {
  return (
    <OTPField.Root
      data-slot="pin-input"
      aria-label={label}
      length={length}
      value={value}
      onValueChange={(next) => onValueChange(next)}
      {...(onComplete === undefined ? {} : { onValueComplete: (next: string) => onComplete(next) })}
      validationType={numeric ? "numeric" : "alphanumeric"}
      mask={mask}
      disabled={disabled}
      className={cn("flex gap-2", className)}
    >
      {Array.from({ length }, (_, index) => (
        <OTPField.Input
          key={index}
          aria-label={labels.character(label, index + 1, length)}
          placeholder="○"
          className="size-10 rounded-lg border border-input bg-transparent text-center text-base tabular-nums transition-colors outline-none placeholder:text-muted-foreground/50 focus:border-ring focus:ring-3 focus:ring-ring/50 disabled:opacity-50 dark:bg-input/30"
        />
      ))}
    </OTPField.Root>
  );
}

export { PinInput };
