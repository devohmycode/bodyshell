// A field for several lines of text, styled like the one-line field. It grows
// with what is written up to `max-h-48`, about nine lines, then scrolls; give
// it another `max-h-*` to change that height.
import { cn } from "cn";
import { type JSX, splitProps } from "solid-js";

/** The area's look, which the labelled field of form-field.tsx shares. */
const textareaClass =
  "flex field-sizing-content max-h-48 min-h-16 w-full overflow-y-auto rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40";

function Textarea(props: JSX.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return <textarea data-slot="textarea" class={cn(textareaClass, local.class)} {...others} />;
}

export { Textarea, textareaClass };
