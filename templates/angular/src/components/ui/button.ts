// A button in six looks (filled, outlined, quiet, bare, danger, link) and
// four sizes, each with a square version for an icon alone. It sinks by a
// pixel when pressed, unless it opens a popup. A directive on a native
// `<button>` or `<a>`, which keep their own keys and roles; a menu, dialog or
// popover trigger is the same button with its trigger directive beside.
import { computed, Directive, ElementRef, inject, input } from "@angular/core";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // In the dark theme the text on the accent is dark: hovering lightens
        // the accent, so the text keeps its contrast.
        default:
          "bg-primary text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.16)] hover:bg-primary/85 dark:hover:bg-[color-mix(in_oklch,var(--primary),var(--foreground)_12%)]",
        outline:
          "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        // On its pale ground, the danger colour leans toward the page's text
        // in the light theme, where alone it would not read (4.5:1).
        destructive:
          "bg-destructive/10 text-[color:color-mix(in_oklab,var(--color-destructive)_80%,var(--color-foreground))] hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:text-destructive dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-9 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        icon: "size-8",
        "icon-xs": "size-6 rounded-[min(var(--radius-md),10px)] [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-7 rounded-[min(var(--radius-md),12px)]",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

type ButtonLook = VariantProps<typeof buttonVariants>;

@Directive({
  selector: "button[appButton], a[appButton]",
  host: {
    "data-slot": "button",
    "[class]": "classes()",
  },
})
class Button {
  readonly variant = input<ButtonLook["variant"]>("default");
  readonly size = input<ButtonLook["size"]>("default");
  /** More classes; where two disagree, these win over the look's own. */
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(buttonVariants({ variant: this.variant(), size: this.size() }), this.userClass()),
  );

  constructor() {
    // A button in a form does not submit it unless it says `type="submit"`.
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    if (element instanceof HTMLButtonElement && !element.hasAttribute("type")) {
      element.type = "button";
    }
  }
}

export { Button, buttonVariants };
