// A small label in a pill for a status, a count or a tag: filled, quiet,
// outlined, bare until hovered, or in the success, warning or danger colour.
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { type JSX, splitProps } from "solid-js";

const badgeVariants = cva(
  "group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-4xl border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-all has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        secondary: "bg-secondary text-secondary-foreground",
        destructive: "bg-destructive/10 text-destructive dark:bg-destructive/20",
        // The status colour drawn toward the text, so that it reads (4.5:1)
        // on its own tint in both themes.
        success:
          "bg-success/10 text-[color:color-mix(in_oklab,var(--color-success)_70%,var(--color-foreground))] dark:bg-success/20",
        warning:
          "bg-warning/10 text-[color:color-mix(in_oklab,var(--color-warning)_70%,var(--color-foreground))] dark:bg-warning/20",
        outline: "border-border text-foreground",
        ghost: "hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge(props: JSX.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  const [local, others] = splitProps(props, ["class", "variant"]);
  return (
    <span
      data-slot="badge"
      class={cn(badgeVariants({ variant: local.variant }), local.class)}
      {...others}
    />
  );
}

export { Badge, badgeVariants };
