// A notice set apart in the page: an icon, a title, a description and room
// for an action in its corner. Four looks: information (`default`),
// `success` and `warning`, tinted with their colour, and `destructive`, in
// the danger colour, for an error. A warning or an error interrupts a screen
// reader; the others wait their turn. Directives on the elements of the
// page: `<div appAlert>`, `<div appAlertTitle>`…
import { computed, Directive, input } from "@angular/core";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const alertVariants = cva(
  "group/alert relative grid w-full gap-0.5 rounded-lg border px-2.5 py-2 text-left text-sm has-data-[slot=alert-action]:relative has-data-[slot=alert-action]:pr-18 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2 *:[svg]:row-span-2 *:[svg]:translate-y-0.5 *:[svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-card text-card-foreground *:[svg]:text-current",
        // The title and the text keep the card's colours, which read on the
        // tint; the icon takes the status colour, drawn toward the text so it
        // stands out of the canvas in both themes.
        success:
          "border-success/40 bg-success/10 text-card-foreground *:[svg]:text-[color-mix(in_oklch,var(--color-success)_75%,var(--color-foreground))]",
        warning:
          "border-warning/45 bg-warning/10 text-card-foreground *:[svg]:text-[color-mix(in_oklch,var(--color-warning)_75%,var(--color-foreground))]",
        destructive:
          "bg-card text-destructive *:data-[slot=alert-description]:text-destructive/90 *:[svg]:text-current",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

type AlertVariant = NonNullable<VariantProps<typeof alertVariants>["variant"]>;

@Directive({
  selector: "[appAlert]",
  host: {
    "data-slot": "alert",
    "[attr.role]": "role()",
    "[class]": "classes()",
  },
})
class Alert {
  readonly variant = input<AlertVariant>("default");
  readonly userClass = input("", { alias: "class" });

  /** A warning or an error interrupts a screen reader; the rest is a status. */
  protected readonly role = computed(() =>
    this.variant() === "warning" || this.variant() === "destructive" ? "alert" : "status",
  );

  protected readonly classes = computed(() =>
    cn(alertVariants({ variant: this.variant() }), this.userClass()),
  );
}

@Directive({
  selector: "[appAlertTitle]",
  host: {
    "data-slot": "alert-title",
    "[class]": "classes()",
  },
})
class AlertTitle {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(
      "font-medium group-has-[>svg]/alert:col-start-2 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground",
      this.userClass(),
    ),
  );
}

@Directive({
  selector: "[appAlertDescription]",
  host: {
    "data-slot": "alert-description",
    "[class]": "classes()",
  },
})
class AlertDescription {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(
      "text-sm text-balance text-muted-foreground md:text-pretty [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4",
      this.userClass(),
    ),
  );
}

/** Stands in the alert's corner: a button that answers it. */
@Directive({
  selector: "[appAlertAction]",
  host: {
    "data-slot": "alert-action",
    "[class]": "classes()",
  },
})
class AlertAction {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() => cn("absolute top-2 right-2", this.userClass()));
}

export { Alert, AlertAction, AlertDescription, AlertTitle };
