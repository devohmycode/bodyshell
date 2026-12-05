// A short hint beside what the pointer or the focus is on. After the Tooltip
// of affectUI and of beUI (MIT), on Kobalte's Tooltip: it opens on hover and
// on keyboard focus, and Escape closes it.
import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import * as TooltipPrimitive from "@kobalte/core/tooltip";
import { cn } from "cn";
import { type JSX, splitProps, type ValidComponent } from "solid-js";

/** Where it opens is `placement` ("top" by default, "right", "bottom-start"…). */
function Tooltip(props: TooltipPrimitive.TooltipRootProps) {
  return (
    <TooltipPrimitive.Root
      gutter={6}
      openDelay={300}
      closeDelay={0}
      placement="top"
      {...props}
    />
  );
}

/** Takes a button's look from `buttonVariants`. */
const TooltipTrigger = TooltipPrimitive.Trigger;

type ContentProps<T extends ValidComponent = "div"> = TooltipPrimitive.TooltipContentProps<T> & {
  readonly class?: string | undefined;
  readonly children?: JSX.Element;
};

function TooltipContent<T extends ValidComponent = "div">(props: PolymorphicProps<T, ContentProps<T>>) {
  const [local, others] = splitProps(props as ContentProps, ["class"]);
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        class={cn(
          "z-50 flex w-fit max-w-64 origin-(--kb-tooltip-content-transform-origin) items-center gap-1.5 rounded-md bg-foreground px-2 py-1 text-xs text-balance text-background duration-100 data-expanded:animate-in data-expanded:fade-in-0 data-expanded:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          local.class,
        )}
        {...others}
      />
    </TooltipPrimitive.Portal>
  );
}

export { Tooltip, TooltipContent, TooltipTrigger };
