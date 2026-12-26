// A field that picks one option from a list: a labelled box where typing
// filters the choices, a button that shows them all, a check on the option
// chosen, and a line when nothing matches. After the ComboBox of the Bodyshell
// Vue template, on Base UI.
import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox";
import { cn } from "cn";
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import { useId } from "react";

export interface ComboOption {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean;
}

export interface ComboboxLabels {
  readonly placeholder: string;
  /** Shown when nothing matches what was typed. */
  readonly empty: string;
  /** Names the button that shows every choice. */
  readonly showChoices: string;
}

function Combobox({
  options,
  value,
  onValueChange,
  label,
  placeholder,
  emptyText,
  disabled = false,
  labels,
  className,
}: {
  readonly options: ReadonlyArray<ComboOption>;
  /** The value of the option chosen. */
  readonly value: string | undefined;
  readonly onValueChange: (value: string | undefined) => void;
  readonly label: string;
  /** In place of the placeholder of `labels`. */
  readonly placeholder?: string;
  /** In place of the empty line of `labels`. */
  readonly emptyText?: string;
  readonly disabled?: boolean;
  readonly labels: ComboboxLabels;
  readonly className?: string;
}) {
  const id = useId();
  const chosen = options.find((option) => option.value === value) ?? null;
  return (
    <div data-slot="combobox" className={cn("grid gap-1", className)}>
      <label htmlFor={id} className="text-sm font-medium wrap-anywhere">
        {label}
      </label>
      <ComboboxPrimitive.Root
        items={options}
        value={chosen}
        onValueChange={(next: ComboOption | null) => onValueChange(next?.value)}
        itemToStringLabel={(option: ComboOption) => option.label}
        disabled={disabled}
      >
        <ComboboxPrimitive.InputGroup className="flex h-8 w-56 max-w-full items-center rounded-lg border border-input pr-0.5 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 data-disabled:opacity-50 dark:bg-foreground/4">
          <ComboboxPrimitive.Input
            id={id}
            placeholder={placeholder ?? labels.placeholder}
            className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-sm outline-none placeholder:text-muted-foreground"
          />
          <ComboboxPrimitive.Trigger
            aria-label={labels.showChoices}
            className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <ChevronsUpDownIcon className="size-4" />
          </ComboboxPrimitive.Trigger>
        </ComboboxPrimitive.InputGroup>
        <ComboboxPrimitive.Portal>
          <ComboboxPrimitive.Positioner sideOffset={4} className="isolate z-50 outline-none">
            <ComboboxPrimitive.Popup className="max-h-[min(20rem,var(--available-height))] w-(--anchor-width) origin-(--transform-origin) overflow-y-auto rounded-lg bg-popover p-1 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
              <ComboboxPrimitive.Empty className="px-2 py-1.5 text-muted-foreground empty:hidden">
                {emptyText ?? labels.empty}
              </ComboboxPrimitive.Empty>
              <ComboboxPrimitive.List className="outline-none">
                {(option: ComboOption) => (
                  <ComboboxPrimitive.Item
                    key={option.value}
                    value={option}
                    disabled={option.disabled === true}
                    className="flex cursor-default items-center gap-2 rounded-md px-2 py-1 outline-none select-none data-disabled:opacity-50 data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                  >
                    <span className="flex-1 wrap-anywhere">{option.label}</span>
                    <ComboboxPrimitive.ItemIndicator>
                      <CheckIcon className="size-3.5" />
                    </ComboboxPrimitive.ItemIndicator>
                  </ComboboxPrimitive.Item>
                )}
              </ComboboxPrimitive.List>
            </ComboboxPrimitive.Popup>
          </ComboboxPrimitive.Positioner>
        </ComboboxPrimitive.Portal>
      </ComboboxPrimitive.Root>
    </div>
  );
}

export { Combobox };
