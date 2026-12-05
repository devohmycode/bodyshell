// A person or an agent as a small picture: the image, or the initials on a
// quiet fill while it loads and where there is none. A dot in its corner says
// a status, and a group overlaps its avatars and ends with a count. After the
// Avatar of affectUI (MIT). Directives on the elements of the page:
// `<span appAvatar>`, `<img appAvatarImage>`, `<span appAvatarFallback>`…
import { computed, Directive, inject, input, signal } from "@angular/core";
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

type AvatarLook = VariantProps<typeof avatarVariants>;

/** The first letters of the first and last words of a name, at most two. */
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

@Directive({
  selector: "[appAvatar]",
  host: {
    "data-slot": "avatar",
    "[class]": "classes()",
  },
})
class Avatar {
  readonly size = input<AvatarLook["size"]>("default");
  readonly shape = input<AvatarLook["shape"]>("circle");
  readonly userClass = input("", { alias: "class" });

  /** The picture inside has loaded: until then, and where there is none, the fallback shows. */
  readonly loaded = signal(false);

  protected readonly classes = computed(() =>
    cn(avatarVariants({ size: this.size(), shape: this.shape() }), this.userClass()),
  );
}

/** The picture: an `<img>` inside the avatar, shown once it has loaded. */
@Directive({
  selector: "img[appAvatarImage]",
  host: {
    "data-slot": "avatar-image",
    "[class]": "classes()",
    "[hidden]": "!avatar.loaded()",
    "(load)": "avatar.loaded.set(true)",
    "(error)": "avatar.loaded.set(false)",
  },
})
class AvatarImage {
  readonly userClass = input("", { alias: "class" });

  protected readonly avatar = inject(Avatar);
  protected readonly classes = computed(() =>
    cn("size-full rounded-[inherit] object-cover", this.userClass()),
  );
}

/** What shows while there is no picture: initials, or an icon. */
@Directive({
  selector: "[appAvatarFallback]",
  host: {
    "data-slot": "avatar-fallback",
    "[class]": "classes()",
    "[hidden]": "avatar.loaded()",
  },
})
class AvatarFallback {
  readonly userClass = input("", { alias: "class" });

  protected readonly avatar = inject(Avatar);
  protected readonly classes = computed(() =>
    cn(
      "flex size-full items-center justify-center rounded-[inherit] bg-muted [&_svg:not([class*='size-'])]:size-[55%]",
      this.userClass(),
    ),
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
@Directive({
  selector: "[appAvatarStatus]",
  host: {
    "data-slot": "avatar-status",
    role: "img",
    "[attr.aria-label]": "label()",
    "[class]": "classes()",
  },
})
class AvatarStatus {
  readonly status = input<VariantProps<typeof statusVariants>["status"]>("online");
  readonly label = input.required<string>();
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(statusVariants({ status: this.status() }), this.userClass()),
  );
}

@Directive({
  selector: "[appAvatarGroup]",
  host: {
    "data-slot": "avatar-group",
    "[class]": "classes()",
  },
})
class AvatarGroup {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(
      "flex items-center -space-x-1.5 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background",
      this.userClass(),
    ),
  );
}

/** The avatars a group leaves out, as a count: `+3`. */
@Directive({
  selector: "[appAvatarGroupCount]",
  host: {
    "data-slot": "avatar",
    "[class]": "classes()",
  },
})
class AvatarGroupCount {
  readonly size = input<AvatarLook["size"]>("default");
  readonly shape = input<AvatarLook["shape"]>("circle");
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(
      avatarVariants({ size: this.size(), shape: this.shape() }),
      "items-center justify-center bg-muted tabular-nums",
      this.userClass(),
    ),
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
