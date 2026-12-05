// A notice set apart in the page that informs or reports a success, a warning
// or an error, each in its colour: an icon, a title, a description and room
// for an action in its corner. A screen reader announces it as it appears.
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { type JSX, splitProps } from "solid-js";

const alertVariants = cva(
  "group/alert relative grid w-full gap-0.5 rounded-lg border px-2.5 py-2 text-left text-sm has-data-[slot=alert-action]:relative has-data-[slot=alert-action]:pr-18 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2 *:[svg]:row-span-2 *:[svg]:translate-y-0.5 *:[svg]:text-current *:[svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-card text-card-foreground",
        destructive:
          "bg-card text-destructive *:data-[slot=alert-description]:text-destructive/90 *:[svg]:text-current",
        // The status colour drawn toward the text, so that the title and the
        // icon read on the card (4.5:1) in both themes.
        success:
          "bg-card text-[color:color-mix(in_oklab,var(--color-success)_70%,var(--color-card-foreground))]",
        warning:
          "bg-card text-[color:color-mix(in_oklab,var(--color-warning)_70%,var(--color-card-foreground))]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Alert(props: JSX.HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>) {
  const [local, others] = splitProps(props, ["class", "variant"]);
  return (
    <div
      data-slot="alert"
      role="alert"
      class={cn(alertVariants({ variant: local.variant }), local.class)}
      {...others}
    />
  );
}

function AlertTitle(props: JSX.HTMLAttributes<HTMLDivElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return (
    <div
      data-slot="alert-title"
      class={cn(
        "font-medium group-has-[>svg]/alert:col-start-2 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground",
        local.class,
      )}
      {...others}
    />
  );
}

function AlertDescription(props: JSX.HTMLAttributes<HTMLDivElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return (
    <div
      data-slot="alert-description"
      class={cn(
        "text-sm text-balance text-muted-foreground md:text-pretty [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4",
        local.class,
      )}
      {...others}
    />
  );
}

function AlertAction(props: JSX.HTMLAttributes<HTMLDivElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return (
    <div data-slot="alert-action" class={cn("absolute top-2 right-2", local.class)} {...others} />
  );
}

export { Alert, AlertAction, AlertDescription, AlertTitle };
