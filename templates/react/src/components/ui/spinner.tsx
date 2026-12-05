// A turning circle that says something is loading; a screen reader hears the
// word given in `labels`.
import { cn } from "cn";
import { Loader2Icon } from "lucide-react";

function Spinner({
  className,
  labels,
  ...props
}: React.ComponentProps<"svg"> & {
  /** What a screen reader says while it turns. */
  readonly labels: { readonly loading: string };
}) {
  return (
    <Loader2Icon
      data-slot="spinner"
      role="status"
      aria-label={labels.loading}
      className={cn("size-4 animate-spin", className)}
      {...props}
    />
  );
}

export { Spinner };
