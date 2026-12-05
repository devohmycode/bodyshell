// A menu that drops from a button: items, check boxes and radio choices,
// groups under a label, separators and shortcuts. The highlight glides from
// item to item as the pointer or the arrow keys move. On the Angular CDK's
// menu: arrows, Home, End, typing a letter and Escape work as in a system
// menu, and the focus goes back to the button that opened it.
import {
  CdkMenu,
  CdkMenuGroup,
  CdkMenuItem,
  CdkMenuItemCheckbox,
  CdkMenuItemRadio,
  CdkMenuTrigger,
} from "@angular/cdk/menu";
import {
  Component,
  computed,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  model,
  signal,
} from "@angular/core";
import { cn } from "cn";
import { Check, Circle } from "lucide";

import { Icon } from "./icon";
import { uniqueId } from "./lib/id";
import { type Placement, positionsOf } from "./lib/placement";

/** The space between the trigger and its menu, in pixels. */
const GUTTER = 4;

/**
 * On the button that opens the menu, with the menu's template:
 * `<button appButton [appDropdownMenuTrigger]="menu">` and `<ng-template #menu>`.
 */
@Directive({
  selector: "[appDropdownMenuTrigger]",
  hostDirectives: [
    { directive: CdkMenuTrigger, inputs: ["cdkMenuTriggerFor: appDropdownMenuTrigger"] },
  ],
})
class DropdownMenuTrigger {
  /** Where the menu opens: "bottom-start" unless said; it flips where it would not fit. */
  readonly placement = input<Placement>("bottom-start");

  /** The button, which names the menu it opens. */
  readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    if (this.host.id === "") this.host.id = uniqueId("dropdown-menu-trigger");
    const trigger = inject(CdkMenuTrigger);
    // The menu grows from the corner it hangs by.
    trigger.transformOriginSelector = '[data-slot="dropdown-menu-content"]';
    effect(() => {
      trigger.menuPosition = positionsOf(this.placement(), GUTTER);
    });
  }
}

/**
 * The menu itself, inside the trigger's template. Its highlight is one shape
 * that glides from item to item: it follows the item that holds the focus,
 * which the arrow keys and the pointer both move. It appears where it
 * belongs, then slides; under reduced motion it jumps.
 */
@Component({
  selector: "[appDropdownMenuContent]",
  hostDirectives: [CdkMenu],
  host: {
    "data-slot": "dropdown-menu-content",
    "[class]": "classes()",
    "[attr.aria-labelledby]": "trigger?.host.id || null",
    "(focusin)": "follow($event)",
    "(focusout)": "leave($event)",
  },
  template: `
    <ng-content />
    <span
      aria-hidden="true"
      data-slot="dropdown-menu-glide"
      [class]="glide()"
      [style.height.px]="place()?.height"
      [style.transform]="shift()"
    ></span>
  `,
})
class DropdownMenuContent {
  readonly userClass = input("", { alias: "class" });

  /** The button that opened the menu: the CDK builds the menu with the button's injector. */
  protected readonly trigger = inject(DropdownMenuTrigger, { optional: true });
  private readonly popup = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly place = signal<{ readonly top: number; readonly height: number } | undefined>(
    undefined,
  );
  private readonly moved = signal(false);
  private shown = false;

  protected readonly classes = computed(() =>
    cn(
      "relative isolate block max-h-[min(28rem,calc(100dvh-2rem))] min-w-32 animate-in overflow-x-hidden overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none duration-100 fade-in-0 zoom-in-95",
      this.userClass(),
    ),
  );

  protected readonly glide = computed(() =>
    cn(
      "pointer-events-none absolute inset-x-1 top-0 -z-10 rounded-md bg-accent",
      this.moved() && "transition-[transform,height] duration-150 ease-out",
      this.place() === undefined && "invisible",
    ),
  );

  protected readonly shift = computed(() => {
    const at = this.place();
    return at === undefined ? null : `translateY(${at.top}px)`;
  });

  protected follow(event: FocusEvent): void {
    const item = event.target;
    if (!(item instanceof HTMLElement)) return;
    if (!item.matches('[data-slot^="dropdown-menu-"][role^="menuitem"]')) return;
    this.moved.set(this.shown);
    this.shown = true;
    this.place.set({ top: item.offsetTop, height: item.offsetHeight });
  }

  protected leave(event: FocusEvent): void {
    if (!(event.relatedTarget instanceof Node) || !this.popup.contains(event.relatedTarget)) {
      this.shown = false;
      this.moved.set(false);
      this.place.set(undefined);
    }
  }
}

const ITEM =
  "group/dropdown-menu-item relative flex w-full cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-start text-sm outline-hidden select-none focus:text-accent-foreground aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

/**
 * What every kind of item shares: the pointer over it gives it the focus, as the arrow keys do. An item that
 * is `disabled` says so with `aria-disabled` and does nothing, but the arrow keys still reach it: a button
 * the browser disables would be skipped, so that attribute is taken off.
 */
@Directive({
  host: {
    "[attr.disabled]": "null",
    "(pointermove)": "reach($event)",
  },
})
abstract class MenuItemBase {
  readonly userClass = input("", { alias: "class" });

  private readonly menu = inject(CdkMenu);
  private readonly item = inject(CdkMenuItem);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected reach(event: PointerEvent): void {
    if (event.pointerType !== "mouse" || this.item.disabled) return;
    if (document.activeElement !== this.element) this.menu.setActiveMenuItem(this.item);
  }
}

/** An action of the menu: `(triggered)` hears a click, Enter or Space. */
@Directive({
  selector: "[appDropdownMenuItem]",
  hostDirectives: [
    {
      directive: CdkMenuItem,
      inputs: ["cdkMenuItemDisabled: disabled"],
      outputs: ["cdkMenuItemTriggered: triggered"],
    },
  ],
  host: {
    "data-slot": "dropdown-menu-item",
    "[class]": "classes()",
  },
})
class DropdownMenuItem extends MenuItemBase {
  protected readonly classes = computed(() => cn(ITEM, this.userClass()));
}

/** An item that is ticked or not: `[checked]` and `(checkedChange)`, or `[(checked)]`. */
@Component({
  selector: "[appDropdownMenuCheckboxItem]",
  imports: [Icon],
  hostDirectives: [{ directive: CdkMenuItemCheckbox, inputs: ["cdkMenuItemDisabled: disabled"] }],
  host: {
    "data-slot": "dropdown-menu-checkbox-item",
    "[class]": "classes()",
    "[attr.aria-checked]": "checked()",
  },
  template: `
    <ng-content />
    <span class="pointer-events-none absolute right-2 flex items-center">
      @if (checked()) {
        <svg [appIcon]="check" class="size-4"></svg>
      }
    </span>
  `,
})
class DropdownMenuCheckboxItem extends MenuItemBase {
  readonly checked = model(false);

  protected readonly check = Check;

  protected readonly classes = computed(() => cn(ITEM, "pr-8", this.userClass()));

  constructor() {
    super();
    const item = inject(CdkMenuItemCheckbox);
    item.triggered.subscribe(() => this.checked.update((now) => !now));
    effect(() => {
      item.checked = this.checked();
    });
  }
}

/** A group of items; with a `DropdownMenuLabel` inside, a screen reader names it. */
@Directive({
  selector: "[appDropdownMenuGroup]",
  hostDirectives: [CdkMenuGroup],
  host: { "[attr.aria-labelledby]": "labelId()" },
})
class DropdownMenuGroup {
  /** The id of the label inside, which names the group. */
  readonly labelId = signal<string | undefined>(undefined);
}

/** Items of which one is chosen: `[value]` and `(valueChange)`, or `[(value)]`. */
@Directive({
  selector: "[appDropdownMenuRadioGroup]",
  hostDirectives: [CdkMenuGroup],
})
class DropdownMenuRadioGroup {
  readonly value = model<string>();
}

/** One choice of a `DropdownMenuRadioGroup`, which it must stand inside. */
@Component({
  selector: "[appDropdownMenuRadioItem]",
  imports: [Icon],
  hostDirectives: [{ directive: CdkMenuItemRadio, inputs: ["cdkMenuItemDisabled: disabled"] }],
  host: {
    "data-slot": "dropdown-menu-radio-item",
    "[class]": "classes()",
    "[attr.aria-checked]": "checked()",
  },
  template: `
    <ng-content />
    <span class="pointer-events-none absolute right-2 flex items-center">
      @if (checked()) {
        <svg [appIcon]="dot" class="size-2 fill-current"></svg>
      }
    </span>
  `,
})
class DropdownMenuRadioItem extends MenuItemBase {
  readonly value = input.required<string>();

  protected readonly dot = Circle;
  private readonly group = inject(DropdownMenuRadioGroup);
  protected readonly checked = computed(() => this.group.value() === this.value());
  protected readonly classes = computed(() => cn(ITEM, "pr-8", this.userClass()));

  constructor() {
    super();
    inject(CdkMenuItemRadio).triggered.subscribe(() => this.group.value.set(this.value()));
  }
}

/** A group's title; it must stand inside its `DropdownMenuGroup`. */
@Directive({
  selector: "[appDropdownMenuLabel]",
  host: {
    "data-slot": "dropdown-menu-label",
    "[id]": "id",
    "[class]": "classes()",
  },
})
class DropdownMenuLabel {
  readonly userClass = input("", { alias: "class" });

  protected readonly id = uniqueId("menu-label");
  protected readonly classes = computed(() =>
    cn("block px-1.5 py-1 text-xs font-medium text-muted-foreground", this.userClass()),
  );

  constructor() {
    inject(DropdownMenuGroup, { optional: true })?.labelId.set(this.id);
  }
}

@Directive({
  selector: "[appDropdownMenuSeparator]",
  host: {
    "data-slot": "dropdown-menu-separator",
    role: "separator",
    "[class]": "classes()",
  },
})
class DropdownMenuSeparator {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn("-mx-1 my-1 block h-px border-none bg-border", this.userClass()),
  );
}

/** The keys that do the same as an item, at its end. */
@Directive({
  selector: "[appDropdownMenuShortcut]",
  host: {
    "data-slot": "dropdown-menu-shortcut",
    "[class]": "classes()",
  },
})
class DropdownMenuShortcut {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn("ml-auto pl-4 text-xs tracking-widest text-muted-foreground", this.userClass()),
  );
}

export {
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
};
