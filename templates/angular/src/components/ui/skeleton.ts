// A grey shape where content will stand, pulsing while it loads. After the
// Skeleton of affectUI (MIT) and of shadcn/ui. A directive on a `<div>` that
// its classes size.
import { computed, Directive, input } from "@angular/core";
import { cn } from "cn";

@Directive({
  selector: "[appSkeleton]",
  host: {
    "data-slot": "skeleton",
    "aria-hidden": "true",
    "[class]": "classes()",
  },
})
class Skeleton {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn("animate-pulse rounded-md bg-muted", this.userClass()),
  );
}

export { Skeleton };
