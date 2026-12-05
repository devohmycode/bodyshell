// A person or an agent as a small picture: the image, or the initials on a
// quiet fill while it loads and where there is none. A dot in its corner says
// a status, and a group overlaps its avatars and ends with a count.
// After the Avatar of affectUI (MIT), on Base UI.
import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const avatarVariants = cva(
  "relative inline-flex shrink-0 align-middle font-medium text-muted-foreground select-none",
  {
    variants: {
      size: {
        xs: "size-5 text-[0.6rem]",
        sm: "size-6 text-[0.65rem]",
        default: "size-8 text-xs",
        lg: "size-10 text-sm",
      },
      shape: {
        circle: "rounded-full",
        square: "rounded-[30%]",
      },
    },
    defaultVariants: { size: "default", shape: "circle" },
  },
);

/** The first letters of the first and last words of a name, at most two. */
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

function Avatar({
  className,
  size,
  shape,
  ...props
}: AvatarPrimitive.Root.Props & VariantProps<typeof avatarVariants>) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      className={cn(avatarVariants({ size, shape }), className)}
      {...props}
    />
  );
}

function AvatarImage({ className, ...props }: AvatarPrimitive.Image.Props) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      className={cn("size-full rounded-[inherit] object-cover", className)}
      {...props}
    />
  );
}

function AvatarFallback({ className, ...props }: AvatarPrimitive.Fallback.Props) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      className={cn(
        "flex size-full items-center justify-center rounded-[inherit] bg-muted [&_svg:not([class*='size-'])]:size-[55%]",
        className,
      )}
      {...props}
    />
  );
}

const statusVariants = cva(
  "absolute -right-px -bottom-px size-[30%] min-h-2 min-w-2 rounded-full ring-2 ring-background",
  {
    variants: {
      status: {
        online: "bg-success",
        busy: "bg-destructive",
        away: "bg-warning",
        offline: "bg-muted-foreground",
      },
    },
    defaultVariants: { status: "online" },
  },
);

/** A dot in the avatar's corner; `label` is what a screen reader says for it. */
function AvatarStatus({
  status,
  label,
  className,
}: VariantProps<typeof statusVariants> & {
  readonly label: string;
  readonly className?: string;
}) {
  return (
    <span
      data-slot="avatar-status"
      role="img"
      aria-label={label}
      className={cn(statusVariants({ status }), className)}
    />
  );
}

function AvatarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-group"
      className={cn(
        "flex items-center -space-x-1.5 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background",
        className,
      )}
      {...props}
    />
  );
}

/** The avatars a group leaves out, as a count: `+3`. */
function AvatarGroupCount({
  className,
  size,
  shape,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof avatarVariants>) {
  return (
    <span
      data-slot="avatar"
      className={cn(
        avatarVariants({ size, shape }),
        "items-center justify-center bg-muted tabular-nums",
        className,
      )}
      {...props}
    />
  );
}

export {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
  AvatarStatus,
  initialsOf,
};
