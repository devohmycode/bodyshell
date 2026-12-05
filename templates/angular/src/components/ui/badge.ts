// A small label in a pill for a status, a count or a tag: filled with the
// accent, quiet (neutral), outlined, bare until hovered, or tinted with the
// success, warning or danger colour. A directive on a `<span>` or a link.
import { computed, Directive, input } from "@angular/core";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const badgeVariants = cva(
  "group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-4xl border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-all has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        secondary: "bg-secondary text-secondary-foreground",
        // The status colours are drawn toward the text: on their tint they
        // read in both themes, where the bare colour would not on a light
        // canvas.
        success:
          "bg-success/15 text-[color-mix(in_oklch,var(--color-success)_60%,var(--color-foreground))] dark:bg-success/20",
        warning:
          "bg-warning/15 text-[color-mix(in_oklch,var(--color-warning)_60%,var(--color-foreground))] dark:bg-warning/20",
        destructive:
          "bg-destructive/10 text-[color-mix(in_oklch,var(--color-destructive)_80%,var(--color-foreground))] dark:bg-destructive/20",
        outline: "border-border text-foreground",
        ghost: "hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

@Directive({
  selector: "[appBadge]",
  host: {
    "data-slot": "badge",
    "[class]": "classes()",
  },
})
class Badge {
  readonly variant = input<VariantProps<typeof badgeVariants>["variant"]>("default");
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(badgeVariants({ variant: this.variant() }), this.userClass()),
  );
}

export { Badge, badgeVariants };
