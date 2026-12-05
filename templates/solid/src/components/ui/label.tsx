// The name of a field, on one line with an icon or a control when it holds
// one, dimmed when its field or group is disabled.
import { cn } from "cn";
import { type JSX, splitProps } from "solid-js";

function Label(props: JSX.LabelHTMLAttributes<HTMLLabelElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return (
    <label
      data-slot="label"
      class={cn(
        "flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        local.class,
      )}
      {...others}
    />
  );
}

export { Label };
