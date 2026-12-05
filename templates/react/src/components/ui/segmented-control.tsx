// A strip of side-by-side choices where exactly one is on, to switch a view
// or a mode in place; unlike tabs, it holds no panels. The arrow keys move the
// choice. After the SegmentedControl of the Bodyshell Vue template, on Base UI.
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";

export interface SegmentedOption {
  readonly value: string;
  readonly label: string;
}

function SegmentedControl({
  options,
  value,
  onValueChange,
  label,
  className,
}: {
  readonly options: ReadonlyArray<SegmentedOption>;
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  /** Names the strip for a screen reader. */
  readonly label: string;
  readonly className?: string;
}) {
  return (
    <RadioGroup
      data-slot="segmented-control"
      aria-label={label}
      value={value}
      onValueChange={(next) => onValueChange(String(next))}
      className={cn("inline-flex w-fit gap-0.5 rounded-lg bg-muted p-0.5", className)}
    >
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          className="rounded-md px-3 py-1 text-[0.8rem] text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:bg-background data-checked:text-foreground data-checked:shadow-sm"
        >
          {option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}

export { SegmentedControl };
