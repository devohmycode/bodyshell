// A list of items to choose from: one, or several with `multiple`, the
// chosen ones in the theme's accent. On the Angular CDK's listbox: one stop
// for the Tab key, the arrow keys move, Home and End go to the ends, typing
// the first letters finds an item, a click or Space chooses; Enter or a
// double click opens the item.
import { CdkListbox, CdkOption } from "@angular/cdk/listbox";
import {
  computed,
  DestroyRef,
  Directive,
  effect,
  inject,
  input,
  model,
  output,
} from "@angular/core";
import { cn } from "cn";

/**
 * The list, named with `aria-label`: `<div appList [(value)]="chosen" (open)="show($event)">`.
 * Alone, choosing follows the arrow keys; with `multiple`, Space or a click
 * adds an item or takes it out, and Shift with the arrows chooses a run.
 */
@Directive({
  selector: "[appList]",
  hostDirectives: [
    {
      directive: CdkListbox,
      inputs: ["cdkListboxMultiple: multiple", "cdkListboxDisabled: disabled"],
    },
  ],
  host: {
    "data-slot": "list",
    "[class]": "classes()",
  },
})
class List {
  /** The values of the chosen items: `[(value)]`, or `[value]` and `(valueChange)`. */
  readonly value = model<ReadonlyArray<string>>([]);
  readonly userClass = input("", { alias: "class" });
  /** An item was opened, by Enter or a double click: its value. */
  readonly open = output<string>();

  readonly listbox = inject<CdkListbox<string>>(CdkListbox);

  protected readonly classes = computed(() =>
    cn(
      "flex flex-col gap-0.5 overflow-y-auto rounded-lg border p-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:opacity-50",
      this.userClass(),
    ),
  );

  constructor() {
    // The list shows the value it is given, and gives back the one the reader makes.
    effect(() => {
      this.listbox.value = this.value();
    });
    const changes = this.listbox.valueChange.subscribe(({ value }) => this.value.set(value));
    inject(DestroyRef).onDestroy(() => changes.unsubscribe());
  }
}

/**
 * One item, with its value: `<div appListItem="report">`. What it holds is
 * its label; `label` gives the text that typing finds, when it differs.
 */
@Directive({
  selector: "[appListItem]",
  hostDirectives: [
    {
      directive: CdkOption,
      inputs: [
        "cdkOption: appListItem",
        "cdkOptionDisabled: disabled",
        "cdkOptionTypeaheadLabel: label",
      ],
    },
  ],
  host: {
    "data-slot": "list-item",
    "[class]": "classes()",
    "(focus)": "follow()",
    "(keydown.enter)": "openByKey($event)",
    "(dblclick)": "openItem()",
  },
})
class ListItem {
  readonly userClass = input("", { alias: "class" });

  private readonly list = inject(List);
  private readonly option = inject<CdkOption<string>>(CdkOption);

  protected readonly classes = computed(() =>
    cn(
      "group/list-item flex min-h-8 shrink-0 cursor-default items-center gap-2 rounded-md px-2 py-1 text-sm outline-none select-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-inset aria-disabled:pointer-events-none aria-disabled:opacity-50 aria-selected:bg-primary aria-selected:text-primary-foreground aria-selected:hover:bg-primary/90 dark:aria-selected:hover:bg-[color-mix(in_oklch,var(--primary),var(--foreground)_10%)] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
      this.userClass(),
    ),
  );

  /** Alone, the item the arrow keys or the pointer bring the focus to is chosen. */
  protected follow(): void {
    if (this.list.listbox.multiple || this.option.disabled || this.option.isSelected()) return;
    this.list.value.set([this.option.value]);
  }

  protected openByKey(event: Event): void {
    const key = event as KeyboardEvent;
    // Shift+Enter is the listbox's own: it chooses a run of items.
    if (key.shiftKey || key.altKey || key.ctrlKey || key.metaKey) return;
    // Before the listbox, which would take Enter for a choice.
    event.preventDefault();
    event.stopPropagation();
    this.openItem();
  }

  protected openItem(): void {
    if (!this.option.disabled) this.list.open.emit(this.option.value);
  }
}

/** What stands at the end of an item, quieter: a size, a date, a count. */
@Directive({
  selector: "[appListItemMeta]",
  host: {
    "data-slot": "list-item-meta",
    "[class]": "classes()",
  },
})
class ListItemMeta {
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(
      "ml-auto shrink-0 text-xs text-muted-foreground tabular-nums group-aria-selected/list-item:text-primary-foreground/90",
      this.userClass(),
    ),
  );
}

export { List, ListItem, ListItemMeta };
