// A turning circle that says something is loading; a screen reader hears the
// word given in `labels`.
import { Component, computed, input } from "@angular/core";
import { cn } from "cn";
import { LoaderCircle } from "lucide";

import { Icon } from "./icon";

@Component({
  selector: "app-spinner",
  imports: [Icon],
  host: {
    "data-slot": "spinner",
    role: "status",
    "[attr.aria-label]": "labels().loading",
    class: "inline-flex shrink-0",
  },
  template: `<svg [appIcon]="circle" [class]="classes()"></svg>`,
})
class Spinner {
  /** What a screen reader says while it turns. */
  readonly labels = input.required<{ readonly loading: string }>();
  /** For the circle: its size, its colour. */
  readonly userClass = input("", { alias: "class" });

  protected readonly circle = LoaderCircle;
  protected readonly classes = computed(() => cn("size-4 animate-spin", this.userClass()));
}

export { Spinner };
