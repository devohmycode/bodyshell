// A floating card that opens beside its trigger, for more than a hint: a
// short form, details or a list. On Kobalte's Popover: the focus moves into
// it, Escape or a click outside closes it.
import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import * as PopoverPrimitive from "@kobalte/core/popover";
import { cn } from "cn";
import { type JSX, splitProps, type ValidComponent } from "solid-js";

function Popover(props: PopoverPrimitive.PopoverRootProps) {
  return <PopoverPrimitive.Root gutter={4} {...props} />;
}

/** Takes a button's look from `buttonVariants`. */
const PopoverTrigger = PopoverPrimitive.Trigger;

const PopoverTitle = PopoverPrimitive.Title;
const PopoverDescription = PopoverPrimitive.Description;

type ContentProps<T extends ValidComponent = "div"> = PopoverPrimitive.PopoverContentProps<T> & {
  readonly class?: string | undefined;
  readonly children?: JSX.Element;
};

function PopoverContent<T extends ValidComponent = "div">(
  props: PolymorphicProps<T, ContentProps<T>>,
) {
  const [local, others] = splitProps(props as ContentProps, ["class"]);
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        class={cn(
          "z-50 flex w-72 origin-(--kb-popover-content-transform-origin) flex-col gap-2.5 rounded-lg bg-popover p-2.5 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100 data-expanded:animate-in data-expanded:fade-in-0 data-expanded:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          local.class,
        )}
        {...others}
      />
    </PopoverPrimitive.Portal>
  );
}

export { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger };
