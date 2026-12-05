// A region that scrolls under thin bars of the theme, reached by the Tab key
// and scrolled by the arrows as by the wheel; name it with `aria-label`.
// After the Scroll Area of affectUI (MIT), on the browser's own scrolling.
import { Component, computed, input } from "@angular/core";
import { cn } from "cn";

@Component({
  selector: "app-scroll-area",
  host: {
    "data-slot": "scroll-area",
    "[class]": "classes()",
    // This names the box that scrolls, inside.
    "[attr.aria-label]": "null",
  },
  template: `
    <div
      data-slot="scroll-area-viewport"
      role="region"
      tabindex="0"
      [attr.aria-label]="ariaLabel()"
      [class]="viewport()"
    >
      <ng-content />
    </div>
  `,
})
class ScrollArea {
  /** What a screen reader calls the region. */
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  /** For the box that scrolls: a padding. */
  readonly viewportClass = input("");
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn("relative block overflow-hidden", this.userClass()),
  );

  protected readonly viewport = computed(() =>
    cn(
      "size-full overflow-auto overscroll-contain rounded-[inherit] outline-none [scrollbar-color:transparent_transparent] hover:[scrollbar-color:color-mix(in_oklab,var(--foreground)_28%,transparent)_transparent] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:[scrollbar-color:color-mix(in_oklab,var(--foreground)_28%,transparent)_transparent]",
      this.viewportClass(),
    ),
  );
}

export { ScrollArea };
