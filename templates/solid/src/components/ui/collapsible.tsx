// A block that folds: a trigger and a panel whose height opens and shuts.
// After the Collapsible of beUI (MIT), on Kobalte's Collapsible: the trigger
// is a button, Enter and Space fold it.
import * as CollapsiblePrimitive from "@kobalte/core/collapsible";
import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import { cn } from "cn";
import { splitProps, type ValidComponent } from "solid-js";

const Collapsible = CollapsiblePrimitive.Root;

/** Its `data-expanded` turns a chevron inside it (`group-data-expanded:rotate-180`). */
const CollapsibleTrigger = CollapsiblePrimitive.Trigger;

type ContentProps<T extends ValidComponent = "div"> =
  CollapsiblePrimitive.CollapsibleContentProps<T> & { readonly class?: string | undefined };

function CollapsibleContent<T extends ValidComponent = "div">(
  props: PolymorphicProps<T, ContentProps<T>>,
) {
  const [local, others] = splitProps(props as ContentProps, ["class"]);
  return (
    <CollapsiblePrimitive.Content
      data-slot="collapsible-content"
      class={cn(
        "overflow-hidden data-closed:animate-collapsible-up data-expanded:animate-collapsible-down",
        local.class,
      )}
      {...others}
    />
  );
}

export { Collapsible, CollapsibleContent, CollapsibleTrigger };
