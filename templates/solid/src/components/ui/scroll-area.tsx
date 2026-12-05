// A region that scrolls under thin bars of the theme, reached by the Tab key
// and scrolled by the arrows as by the wheel; name it with `aria-label`.
// After the Scroll Area of affectUI (MIT), on the browser's own scrolling.
import { cn } from "cn";
import { type JSX, splitProps } from "solid-js";

function ScrollArea(
  props: JSX.HTMLAttributes<HTMLDivElement> & {
    /** For the box that scrolls: a padding. */
    readonly viewportClass?: string;
  },
) {
  const [local, others] = splitProps(props, ["class", "viewportClass", "children"]);
  return (
    <div data-slot="scroll-area" class={cn("relative overflow-hidden", local.class)}>
      <div
        data-slot="scroll-area-viewport"
        role="region"
        tabIndex={0}
        class={cn(
          "size-full overflow-auto overscroll-contain rounded-[inherit] outline-none [scrollbar-color:transparent_transparent] hover:[scrollbar-color:color-mix(in_oklab,var(--foreground)_28%,transparent)_transparent] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:[scrollbar-color:color-mix(in_oklab,var(--foreground)_28%,transparent)_transparent]",
          local.viewportClass,
        )}
        {...others}
      >
        {local.children}
      </div>
    </div>
  );
}

export { ScrollArea };
