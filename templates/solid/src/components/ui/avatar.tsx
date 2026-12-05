// A person or an agent as a small picture: the image, or the initials on a
// quiet fill while it loads and where there is none. A dot in its corner says
// a status, and a group overlaps its avatars and ends with a count. After the
// Avatar of affectUI (MIT), on Kobalte's Image.
import * as ImagePrimitive from "@kobalte/core/image";
import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { type JSX, splitProps, type ValidComponent } from "solid-js";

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

type AvatarProps<T extends ValidComponent = "span"> = ImagePrimitive.ImageRootProps<T> &
  VariantProps<typeof avatarVariants> & { readonly class?: string | undefined };

function Avatar<T extends ValidComponent = "span">(props: PolymorphicProps<T, AvatarProps<T>>) {
  const [local, others] = splitProps(props as AvatarProps, ["class", "size", "shape"]);
  return (
    <ImagePrimitive.Root
      data-slot="avatar"
      class={cn(avatarVariants({ size: local.size, shape: local.shape }), local.class)}
      {...others}
    />
  );
}

type AvatarImageProps<T extends ValidComponent = "img"> = ImagePrimitive.ImageImgProps<T> & {
  readonly class?: string | undefined;
};

function AvatarImage<T extends ValidComponent = "img">(
  props: PolymorphicProps<T, AvatarImageProps<T>>,
) {
  const [local, others] = splitProps(props as AvatarImageProps, ["class"]);
  return (
    <ImagePrimitive.Img
      data-slot="avatar-image"
      class={cn("size-full rounded-[inherit] object-cover", local.class)}
      {...others}
    />
  );
}

type AvatarFallbackProps<T extends ValidComponent = "span"> =
  ImagePrimitive.ImageFallbackProps<T> & { readonly class?: string | undefined };

function AvatarFallback<T extends ValidComponent = "span">(
  props: PolymorphicProps<T, AvatarFallbackProps<T>>,
) {
  const [local, others] = splitProps(props as AvatarFallbackProps, ["class"]);
  return (
    <ImagePrimitive.Fallback
      data-slot="avatar-fallback"
      class={cn(
        "flex size-full items-center justify-center rounded-[inherit] bg-muted [&_svg:not([class*='size-'])]:size-[55%]",
        local.class,
      )}
      {...others}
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
function AvatarStatus(
  props: VariantProps<typeof statusVariants> & {
    readonly label: string;
    readonly class?: string;
  },
) {
  return (
    <span
      data-slot="avatar-status"
      role="img"
      aria-label={props.label}
      class={cn(statusVariants({ status: props.status }), props.class)}
    />
  );
}

function AvatarGroup(props: JSX.HTMLAttributes<HTMLDivElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return (
    <div
      data-slot="avatar-group"
      class={cn(
        "flex items-center -space-x-1.5 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background",
        local.class,
      )}
      {...others}
    />
  );
}

/** The avatars a group leaves out, as a count: `+3`. */
function AvatarGroupCount(
  props: JSX.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof avatarVariants>,
) {
  const [local, others] = splitProps(props, ["class", "size", "shape"]);
  return (
    <span
      data-slot="avatar"
      class={cn(
        avatarVariants({ size: local.size, shape: local.shape }),
        "items-center justify-center bg-muted tabular-nums",
        local.class,
      )}
      {...others}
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
