// A key of the keyboard, as a list's foot or a line names it; hidden on a
// small screen, which has no keyboard to speak of. And the sign that stands
// for a name where there is no mark for it: its initial, in a small box.
import { booleanAttribute, Component, computed, Directive, input } from "@angular/core";
import { cn } from "cn";

@Directive({
  selector: "kbd[appKbd]",
  host: { "[class]": "classes()" },
})
class Kbd {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(
      "rounded border bg-muted px-1 font-sans text-[0.65rem] leading-4 max-sm:hidden",
      this.userClass(),
    ),
  );
}

/** A name's initial in a small box, drawn for the eye: the name is written beside it. */
@Component({
  selector: "app-glyph",
  host: {
    "aria-hidden": "true",
    "[class]": "classes()",
  },
  template: `{{ text() }}`,
})
class Glyph {
  readonly text = input.required<string>();
  readonly dim = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(() =>
    cn(
      "grid size-5 shrink-0 place-items-center rounded-md border bg-muted text-[0.7rem] leading-none font-semibold",
      this.dim() && "opacity-55",
    ),
  );
}

export { Glyph, Kbd };
