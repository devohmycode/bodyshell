// A checkbox whose check draws itself, with a state for "some of them".
// After the Checkbox of affectUI (MIT), on Base UI.
import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { cn } from "cn";

function Checkbox({ className, ...props }: CheckboxPrimitive.Root.Props) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer relative inline-flex size-4 shrink-0 items-center justify-center rounded-[5px] border border-input bg-background transition-colors outline-none after:absolute after:-inset-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground data-disabled:cursor-not-allowed data-disabled:opacity-50 data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground dark:bg-input/30 dark:data-checked:bg-primary dark:data-indeterminate:bg-primary",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="group/indicator grid place-items-center"
      >
        <svg viewBox="0 0 16 16" fill="none" aria-hidden className="size-3.5">
          <path
            d="M3.5 8.4l3 3 6-6.8"
            pathLength={1}
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-[stroke-dashoffset] duration-200 ease-out [stroke-dasharray:1] [stroke-dashoffset:0] group-data-indeterminate/indicator:hidden group-data-starting-style/indicator:[stroke-dashoffset:1]"
          />
          <path
            d="M4 8h8"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            className="hidden group-data-indeterminate/indicator:block"
          />
        </svg>
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
