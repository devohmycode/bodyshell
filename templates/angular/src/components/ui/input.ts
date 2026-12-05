// A one-line text field: outlined, ringed while it has the focus, and edged
// in red when `aria-invalid` says its value is wrong. A directive on a native
// `<input>`.
import { computed, Directive, input } from "@angular/core";
import { cn } from "cn";

/** The field's look, which the labelled field of form-field.ts shares. */
const inputClass =
  "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40";

@Directive({
  selector: "input[appInput]",
  host: {
    "data-slot": "input",
    "[class]": "classes()",
  },
})
class Input {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() => cn(inputClass, this.userClass()));
}

export { Input, inputClass };
