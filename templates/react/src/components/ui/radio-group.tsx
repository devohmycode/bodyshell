// A set of radio buttons to choose one option: each has a label and an
// optional line under it, laid out in a column or in a row. After the
// RadioGroup of the Bodyshell Vue template, on Base UI.
import { Radio } from "@base-ui/react/radio";
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";
import { cn } from "cn";
import { useId } from "react";

export interface RadioOption {
  readonly value: string;
  readonly label: string;
  readonly description?: string;
  readonly disabled?: boolean;
}

function RadioGroup({
  options,
  value,
  onValueChange,
  label,
  orientation = "vertical",
  disabled = false,
  className,
}: {
  readonly options: ReadonlyArray<RadioOption>;
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  /** Names the group for a screen reader. */
  readonly label: string;
  readonly orientation?: "vertical" | "horizontal";
  readonly disabled?: boolean;
  readonly className?: string;
}) {
  const id = useId();
  return (
    <RadioGroupPrimitive
      data-slot="radio-group"
      aria-label={label}
      value={value}
      onValueChange={(next) => onValueChange(String(next))}
      disabled={disabled}
      className={cn(
        "flex gap-3",
        orientation === "vertical" ? "flex-col" : "flex-row flex-wrap gap-x-5",
        className,
      )}
    >
      {options.map((option, index) => {
        const item = `${id}-${index}`;
        const note = `${item}-note`;
        return (
          <div key={option.value} className="flex items-start gap-2">
            <Radio.Root
              id={item}
              value={option.value}
              disabled={option.disabled === true}
              {...(option.description === undefined ? {} : { "aria-describedby": note })}
              className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-input transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:border-primary data-disabled:opacity-50 dark:bg-input/30"
            >
              <Radio.Indicator className="size-2 rounded-full bg-primary" />
            </Radio.Root>
            <div className="grid gap-0.5">
              <label htmlFor={item} className="text-sm wrap-anywhere">
                {option.label}
              </label>
              {option.description === undefined ? null : (
                <span id={note} className="text-xs wrap-anywhere text-muted-foreground">
                  {option.description}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </RadioGroupPrimitive>
  );
}

export { RadioGroup };
