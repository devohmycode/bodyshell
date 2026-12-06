// A thin line between two parts of a screen, across or down
// (`orientation`). On Kobalte's Separator.
import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import * as SeparatorPrimitive from "@kobalte/core/separator";
import { cn } from "cn";
import { splitProps, type ValidComponent } from "solid-js";

type SeparatorProps<T extends ValidComponent = "hr"> = SeparatorPrimitive.SeparatorRootProps<T> & {
  readonly class?: string | undefined;
};

function Separator<T extends ValidComponent = "hr">(props: PolymorphicProps<T, SeparatorProps<T>>) {
  const [local, others] = splitProps(props as SeparatorProps, ["class"]);
  return (
    <SeparatorPrimitive.Root
      data-slot="separator"
      class={cn(
        "shrink-0 border-none bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-auto data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch",
        local.class,
      )}
      {...others}
    />
  );
}

export { Separator };
