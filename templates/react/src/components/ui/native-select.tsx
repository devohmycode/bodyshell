// The system's own select, styled like the fields: a box with a chevron, as
// wide as its longest option, in two sizes, and a `ghost` look with no
// border until hovered. Its options can be grouped.
import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import * as React from "react";

type NativeSelectProps = Omit<React.ComponentProps<"select">, "size"> & {
  size?: "sm" | "default";
  /** `ghost`: no border nor background until hovered, for a row of choices inside a box. */
  variant?: "default" | "ghost";
};

/** The text of each option among `children`, inside groups too: what the sizer holds. */
function optionTexts(children: React.ReactNode): ReadonlyArray<string> {
  const texts: Array<string> = [];
  const textOf = (node: React.ReactNode): string =>
    React.Children.toArray(node)
      .map((child) =>
        typeof child === "string" || typeof child === "number"
          ? String(child)
          : React.isValidElement<{ children?: React.ReactNode }>(child)
            ? textOf(child.props.children)
            : "",
      )
      .join("");
  const walk = (node: React.ReactNode) => {
    for (const child of React.Children.toArray(node)) {
      if (!React.isValidElement<{ children?: React.ReactNode }>(child)) continue;
      if (child.type === "optgroup" || child.type === NativeSelectOptGroup) {
        walk(child.props.children);
      } else texts.push(textOf(child.props.children));
    }
  };
  walk(children);
  return texts;
}

function NativeSelect({
  className,
  size = "default",
  variant = "default",
  children,
  ...props
}: NativeSelectProps) {
  return (
    <div
      className={cn(
        "group/native-select relative w-fit has-[select:disabled]:opacity-50",
        className,
      )}
      data-slot="native-select-wrapper"
      data-size={size}
    >
      <select
        data-slot="native-select"
        data-size={size}
        data-variant={variant}
        className="h-8 w-full min-w-0 appearance-none rounded-lg border border-input bg-transparent py-1 pr-8 pl-2.5 text-sm transition-colors outline-none select-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] data-[size=sm]:py-0.5 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-[variant=ghost]:border-transparent data-[variant=ghost]:bg-transparent data-[variant=ghost]:text-muted-foreground data-[variant=ghost]:hover:bg-muted data-[variant=ghost]:hover:text-foreground dark:data-[variant=ghost]:bg-transparent dark:data-[variant=ghost]:hover:bg-muted"
        {...props}
      >
        {children}
      </select>
      {/*
       * As wide as the longest option, as the system's select is: a select
       * the browser draws in the page (`base-select`, index.css) is as wide
       * as the option chosen, and what stands beside it would move.
       */}
      <span
        aria-hidden="true"
        data-slot="native-select-sizer"
        className="pointer-events-none invisible block h-0 overflow-hidden border-x border-transparent pr-8 pl-2.5 text-sm whitespace-pre"
      >
        {optionTexts(children).join("\n")}
      </span>
      <ChevronDownIcon
        className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground select-none"
        aria-hidden="true"
        data-slot="native-select-icon"
      />
    </div>
  );
}

/**
 * The system's colours, for the system's own list. Where the browser draws
 * the list in the page (`appearance: base-select`), index.css gives the
 * options the menus' colours instead.
 */
function NativeSelectOption({ className, ...props }: React.ComponentProps<"option">) {
  return (
    <option
      data-slot="native-select-option"
      className={cn("bg-[Canvas] text-[CanvasText]", className)}
      {...props}
    />
  );
}

function NativeSelectOptGroup({ className, ...props }: React.ComponentProps<"optgroup">) {
  return (
    <optgroup
      data-slot="native-select-optgroup"
      className={cn("bg-[Canvas] text-[CanvasText]", className)}
      {...props}
    />
  );
}

export { NativeSelect, NativeSelectOptGroup, NativeSelectOption };
