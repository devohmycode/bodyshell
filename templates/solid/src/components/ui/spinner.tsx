// A turning circle that says something is loading; a screen reader hears the
// word given in `labels`.
import { cn } from "cn";
import LoaderCircleIcon from "lucide-solid/icons/loader-circle";

function Spinner(props: {
  readonly class?: string;
  /** What a screen reader says while it turns. */
  readonly labels: { readonly loading: string };
  /** `inline-start` or `inline-end` inside a button, which then pads its side less. */
  readonly "data-icon"?: "inline-start" | "inline-end";
}) {
  return (
    <LoaderCircleIcon
      data-slot="spinner"
      data-icon={props["data-icon"]}
      role="status"
      aria-label={props.labels.loading}
      class={cn("size-4 animate-spin", props.class)}
    />
  );
}

export { Spinner };
