// The system's own select, styled like the fields: a box with a chevron, as
// wide as its longest option, in two sizes, and a `ghost` look with no
// border until hovered. Its options are a list of values and labels.
import { cn } from "cn";
import ChevronDownIcon from "lucide-solid/icons/chevron-down";
import { For, type JSX, splitProps } from "solid-js";

interface NativeSelectOption {
  readonly value: string;
  readonly label: string;
  /** The option's language, when it differs from the page's (a language's own name). */
  readonly lang?: string | undefined;
  readonly disabled?: boolean | undefined;
}

type NativeSelectProps = Omit<
  JSX.SelectHTMLAttributes<HTMLSelectElement>,
  "value" | "onChange" | "onInput" | "children" | "size"
> & {
  readonly value: string;
  readonly options: ReadonlyArray<NativeSelectOption>;
  /** An option was chosen. */
  readonly onValueChange: (value: string) => void;
  readonly size?: "sm" | "default";
  /** `ghost`: no border nor background until hovered, for a row of choices inside a box. */
  readonly variant?: "default" | "ghost";
};

function NativeSelect(props: NativeSelectProps) {
  const [local, others] = splitProps(props, [
    "class",
    "value",
    "options",
    "onValueChange",
    "size",
    "variant",
  ]);
  return (
    <div
      class={cn("group/native-select relative w-fit has-[select:disabled]:opacity-50", local.class)}
      data-slot="native-select-wrapper"
      data-size={local.size ?? "default"}
    >
      <select
        data-slot="native-select"
        data-size={local.size ?? "default"}
        data-variant={local.variant ?? "default"}
        class="h-8 w-full min-w-0 appearance-none rounded-lg border border-input bg-transparent py-1 pr-8 pl-2.5 text-sm transition-colors outline-none select-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] data-[size=sm]:py-0.5 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-[variant=ghost]:border-transparent data-[variant=ghost]:bg-transparent data-[variant=ghost]:text-muted-foreground data-[variant=ghost]:hover:bg-muted data-[variant=ghost]:hover:text-foreground dark:data-[variant=ghost]:bg-transparent dark:data-[variant=ghost]:hover:bg-muted"
        value={local.value}
        onChange={(event) => local.onValueChange(event.currentTarget.value)}
        {...others}
      >
        <For each={local.options}>
          {(option) => (
            // The system's colours, for the system's own list. Where the browser draws
            // the list in the page (`appearance: base-select`), index.css gives the
            // options the menus' colours instead.
            <option
              data-slot="native-select-option"
              class="bg-[Canvas] text-[CanvasText]"
              value={option.value}
              lang={option.lang}
              disabled={option.disabled}
              selected={option.value === local.value}
            >
              {option.label}
            </option>
          )}
        </For>
      </select>
      {/*
       * As wide as the longest option, as the system's select is: a select
       * the browser draws in the page (`base-select`, index.css) is as wide
       * as the option chosen, and what stands beside it would move.
       */}
      <span
        aria-hidden="true"
        data-slot="native-select-sizer"
        class="pointer-events-none invisible block h-0 overflow-hidden border-x border-transparent pr-8 pl-2.5 text-sm whitespace-pre"
      >
        {local.options.map((option) => option.label).join("\n")}
      </span>
      <ChevronDownIcon
        class="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground select-none"
        aria-hidden="true"
        data-slot="native-select-icon"
      />
    </div>
  );
}

export { NativeSelect, type NativeSelectOption };
