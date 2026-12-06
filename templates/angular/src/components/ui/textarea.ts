// A field for several lines of text, styled like the one-line field. It
// grows with what is written up to about nine lines (`max-h-48`), then
// scrolls; a `class` with another `max-h-*` moves that limit. A directive on
// a native `<textarea>`.
import { computed, Directive, input } from "@angular/core";
import { cn } from "cn";

/** The area's look, which the labelled field of form-field.ts shares. */
const textareaClass =
  "flex field-sizing-content max-h-48 min-h-16 w-full overflow-y-auto rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40";

@Directive({
  selector: "textarea[appTextarea]",
  host: {
    "data-slot": "textarea",
    "[class]": "classes()",
  },
})
class Textarea {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() => cn(textareaClass, this.userClass()));
}

export { Textarea, textareaClass };
