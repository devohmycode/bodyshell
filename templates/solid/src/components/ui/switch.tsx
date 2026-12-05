// A switch for a setting that applies at once, with its label before it.
// After the Switch of affectUI (MIT), on Kobalte's Switch: Space turns it,
// a click on its label too.
import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import * as SwitchPrimitive from "@kobalte/core/switch";
import { cn } from "cn";
import { type JSX, Show, splitProps, type ValidComponent } from "solid-js";

type SwitchProps<T extends ValidComponent = "div"> = SwitchPrimitive.SwitchRootProps<T> & {
  readonly class?: string | undefined;
  /** The label, before the switch; without one, give the switch an `aria-label`. */
  readonly children?: JSX.Element;
};

function Switch<T extends ValidComponent = "div">(props: PolymorphicProps<T, SwitchProps<T>>) {
  const [local, others] = splitProps(props as SwitchProps, ["class", "children"]);
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      class={cn("group/switch flex items-center gap-3 text-sm", local.class)}
      {...others}
    >
      <SwitchPrimitive.Input class="peer" />
      <Show when={local.children !== undefined}>
        <SwitchPrimitive.Label class="group-data-disabled/switch:opacity-50">
          {local.children}
        </SwitchPrimitive.Label>
      </Show>
      <SwitchPrimitive.Control
        data-slot="switch-control"
        class="relative inline-flex h-[1.15rem] w-8 shrink-0 items-center rounded-full border border-transparent bg-input transition-colors after:absolute after:-inset-x-1 after:-inset-y-2 peer-focus-visible:border-ring peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 data-checked:bg-primary data-disabled:cursor-not-allowed data-disabled:opacity-50 dark:bg-input/80 dark:data-checked:bg-primary"
      >
        <SwitchPrimitive.Thumb
          data-slot="switch-thumb"
          class="pointer-events-none block size-4 rounded-full bg-background shadow-sm transition-transform duration-200 ease-out data-checked:translate-x-[calc(100%-2px)] dark:bg-foreground dark:data-checked:bg-primary-foreground"
        />
      </SwitchPrimitive.Control>
    </SwitchPrimitive.Root>
  );
}

export { Switch };
