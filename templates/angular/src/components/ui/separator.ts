// A thin line between two parts of a screen, across or down
// (`orientation`). A directive on an `<hr>` or a `<div>`, which a screen
// reader hears as a separator.
import { computed, Directive, input } from "@angular/core";
import { cn } from "cn";

@Directive({
  selector: "[appSeparator]",
  host: {
    "data-slot": "separator",
    role: "separator",
    "[attr.aria-orientation]": "orientation() === 'vertical' ? 'vertical' : null",
    "[attr.data-orientation]": "orientation()",
    "[class]": "classes()",
  },
})
class Separator {
  readonly orientation = input<"horizontal" | "vertical">("horizontal");
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(
      "shrink-0 border-none bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-auto data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch",
      this.userClass(),
    ),
  );
}

export { Separator };
