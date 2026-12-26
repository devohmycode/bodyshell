// What to ask next, as a row of chips under an answer or over an empty
// conversation.
import { cn } from "cn";

function Suggestions({
  label,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  /** Names the row for a screen reader. */
  readonly label: string;
}) {
  return (
    <div
      data-slot="suggestions"
      role="group"
      aria-label={label}
      className={cn("flex flex-wrap gap-1.5", className)}
      {...props}
    />
  );
}

function Suggestion({ className, type = "button", ...props }: React.ComponentProps<"button">) {
  return (
    <button
      data-slot="suggestion"
      type={type}
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-full border bg-background px-3 text-[0.8rem] text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 dark:bg-foreground/4 [&_svg]:size-3.5 [&_svg]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

export { Suggestion, Suggestions };
