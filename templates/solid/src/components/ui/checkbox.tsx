// A checkbox whose check draws itself, with a state for "some of them", and
// its label beside it. After the Checkbox of affectUI (MIT), on Kobalte's
// Checkbox: Space ticks it, a click on its label too.
import * as CheckboxPrimitive from "@kobalte/core/checkbox";
import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import { cn } from "cn";
import { type JSX, Show, splitProps, type ValidComponent } from "solid-js";

type CheckboxProps<T extends ValidComponent = "div"> = CheckboxPrimitive.CheckboxRootProps<T> & {
  readonly class?: string | undefined;
  /** The label, beside the box; without one, give the box an `aria-label`. */
  readonly children?: JSX.Element;
};

function Checkbox<T extends ValidComponent = "div">(props: PolymorphicProps<T, CheckboxProps<T>>) {
  const [local, others] = splitProps(props as CheckboxProps, ["class", "children"]);
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      class={cn("group/checkbox flex items-center gap-2 text-sm", local.class)}
      {...others}
    >
      <CheckboxPrimitive.Input class="peer" />
      <CheckboxPrimitive.Control
        data-slot="checkbox-control"
        class="relative inline-flex size-4 shrink-0 items-center justify-center rounded-[5px] border border-input bg-background transition-colors after:absolute after:-inset-2 peer-focus-visible:border-ring peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground data-disabled:cursor-not-allowed data-disabled:opacity-50 data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground data-invalid:border-destructive dark:bg-input/30 dark:data-checked:bg-primary dark:data-indeterminate:bg-primary"
      >
        <CheckboxPrimitive.Indicator data-slot="checkbox-indicator" class="grid place-items-center">
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" class="size-3.5">
            <path
              d="M3.5 8.4l3 3 6-6.8"
              pathLength={1}
              stroke="currentColor"
              stroke-width={2}
              stroke-linecap="round"
              stroke-linejoin="round"
              class="animate-check [stroke-dasharray:1] group-data-indeterminate/checkbox:hidden"
            />
            <path
              d="M4 8h8"
              stroke="currentColor"
              stroke-width={2}
              stroke-linecap="round"
              class="hidden group-data-indeterminate/checkbox:block"
            />
          </svg>
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Control>
      <Show when={local.children !== undefined}>
        <CheckboxPrimitive.Label class="data-disabled:opacity-50">
          {local.children}
        </CheckboxPrimitive.Label>
      </Show>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
