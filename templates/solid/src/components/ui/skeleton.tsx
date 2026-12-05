// A grey shape where content will stand, pulsing while it loads. After the
// Skeleton of affectUI (MIT) and of shadcn/ui.
import { cn } from "cn";
import { type JSX, splitProps } from "solid-js";

function Skeleton(props: JSX.HTMLAttributes<HTMLDivElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      class={cn("animate-pulse rounded-md bg-muted", local.class)}
      {...others}
    />
  );
}

export { Skeleton };
