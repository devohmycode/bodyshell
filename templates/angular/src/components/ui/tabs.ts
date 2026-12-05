// Tabs over panels, with a marker that slides to the chosen one: a line
// under it, or a fill behind it. After the Tabs of beUI (MIT), on the Angular
// CDK's focus key manager: the arrow keys, Home and End move from tab to tab
// and show each one, and the Tab key leaves the row for the panel.
import { FocusKeyManager, type FocusableOption } from "@angular/cdk/a11y";
import {
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  signal,
  viewChild,
} from "@angular/core";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

import { uniqueId } from "./lib/id";

/** Around the row of tabs and their panels: `<div appTabs value="summary">`, or `[(value)]`. */
@Directive({
  selector: "[appTabs]",
  host: {
    "data-slot": "tabs",
    "[class]": "classes()",
  },
})
class Tabs {
  /** The value of the tab shown. */
  readonly value = model<string>();
  readonly userClass = input("", { alias: "class" });

  /** The values that have a panel: a tab names its panel only when there is one. */
  readonly panels = signal<ReadonlyArray<string>>([]);
  private readonly id = uniqueId("tabs");

  protected readonly classes = computed(() => cn("flex flex-col gap-3", this.userClass()));

  tabId(value: string): string {
    return `${this.id}-tab-${value}`;
  }

  panelId(value: string): string {
    return `${this.id}-panel-${value}`;
  }
}

/** One tab of the row, with the value it shows: `<button appTabsTab="summary">`. */
@Directive({
  selector: "button[appTabsTab]",
  host: {
    "data-slot": "tabs-tab",
    role: "tab",
    type: "button",
    "[id]": "tabs.tabId(value())",
    "[attr.aria-selected]": "selected()",
    "[attr.aria-controls]": "controls()",
    "[attr.data-selected]": "selected() ? '' : null",
    "[attr.data-disabled]": "disabled ? '' : null",
    "[attr.tabindex]": "selected() ? 0 : -1",
    "[disabled]": "disabled",
    "[class]": "classes()",
    "(click)": "tabs.value.set(value())",
    "(focus)": "tabs.value.set(value())",
  },
})
class TabsTab implements FocusableOption {
  readonly value = input.required<string>({ alias: "appTabsTab" });
  readonly off = input(false, { alias: "disabled", transform: booleanAttribute });
  readonly userClass = input("", { alias: "class" });

  protected readonly tabs = inject(Tabs);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly selected = computed(() => this.tabs.value() === this.value());
  protected readonly controls = computed(() =>
    this.tabs.panels().includes(this.value()) ? this.tabs.panelId(this.value()) : null,
  );
  protected readonly classes = computed(() =>
    cn(
      "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none select-none group-data-[variant=line]/tabs-list:px-0.5 group-data-[variant=pill]/tabs-list:h-7 group-data-[variant=pill]/tabs-list:px-2.5 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-disabled:pointer-events-none data-disabled:opacity-50 data-selected:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
      this.userClass(),
    ),
  );

  /** What the arrow keys skip (the key manager reads a plain value). */
  get disabled(): boolean {
    return this.off();
  }

  focus(): void {
    this.element.focus();
  }

  /** Where the marker stands for this tab, in its row. */
  box(): { readonly left: number; readonly width: number } {
    return { left: this.element.offsetLeft, width: this.element.offsetWidth };
  }
}

const listVariants = cva("group/tabs-list relative isolate flex w-fit max-w-full items-center", {
  variants: {
    variant: {
      line: "gap-4 border-b",
      pill: "gap-0.5 rounded-lg bg-muted p-0.5",
    },
  },
  defaultVariants: { variant: "line" },
});

/** The row of tabs, named with `aria-label`: `<div appTabsList>`. `variant="pill"` fills the chosen tab. */
@Component({
  selector: "[appTabsList]",
  host: {
    "data-slot": "tabs-list",
    role: "tablist",
    "[attr.data-variant]": "variant()",
    "[class]": "classes()",
    "(keydown)": "keys.onKeydown($event)",
  },
  template: `
    <ng-content />
    <span #marker aria-hidden="true" data-slot="tabs-indicator" [class]="indicator()"></span>
  `,
})
class TabsList {
  readonly variant = input<NonNullable<VariantProps<typeof listVariants>["variant"]>>("line");
  readonly userClass = input("", { alias: "class" });

  private readonly root = inject(Tabs);
  private readonly tabs = contentChildren(TabsTab);
  private readonly marker = viewChild.required<ElementRef<HTMLElement>>("marker");
  private readonly row = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** The marker has a place: from then on it slides instead of jumping. */
  private readonly placed = signal(false);

  protected readonly keys = new FocusKeyManager(this.tabs, inject(Injector))
    .withHorizontalOrientation("ltr")
    .withWrap()
    .withHomeAndEnd();

  protected readonly classes = computed(() =>
    cn(listVariants({ variant: this.variant() }), this.userClass()),
  );

  protected readonly indicator = computed(() =>
    cn(
      "absolute left-0 -z-10 opacity-0",
      this.placed() && "opacity-100 transition-[transform,width] duration-200 ease-out",
      this.variant() === "line"
        ? "-bottom-px h-0.5 rounded-full bg-primary"
        : "top-0.5 bottom-0.5 rounded-md bg-background shadow-sm ring-1 ring-foreground/5 dark:bg-input/60",
    ),
  );

  constructor() {
    // Once the page is drawn, when every tab knows its value, and again when the choice changes.
    afterRenderEffect(() => {
      const tabs = this.tabs();
      if (this.root.value() === undefined) {
        // With no tab chosen, the first one that can be is; this runs again with it chosen.
        const first = tabs.find((tab) => !tab.disabled);
        if (first !== undefined) {
          this.root.value.set(first.value());
          return;
        }
      }
      // The marker takes the chosen tab's place, and the arrow keys start from it.
      const chosen = tabs.find((tab) => tab.selected());
      if (chosen !== undefined) this.keys.updateActiveItem(chosen);
      this.place(chosen);
    });
    // A width that changes (a font, a language) moves it too.
    if (typeof ResizeObserver !== "undefined") {
      const resized = new ResizeObserver(() => this.place(this.tabs().find((tab) => tab.selected())));
      resized.observe(this.row);
      inject(DestroyRef).onDestroy(() => resized.disconnect());
    }
  }

  private place(chosen: TabsTab | undefined): void {
    const marker = this.marker().nativeElement;
    if (chosen === undefined) {
      this.placed.set(false);
      return;
    }
    const { left, width } = chosen.box();
    marker.style.width = `${width}px`;
    marker.style.transform = `translateX(${left}px)`;
    // Read once, so that the first place is drawn before the marker may slide.
    marker.getBoundingClientRect();
    this.placed.set(true);
  }
}

/** The panel of one tab, shown while its tab is chosen: `<div appTabsPanel="summary">`. */
@Directive({
  selector: "[appTabsPanel]",
  host: {
    "data-slot": "tabs-panel",
    role: "tabpanel",
    tabindex: "0",
    "[id]": "tabs.panelId(value())",
    "[attr.aria-labelledby]": "tabs.tabId(value())",
    "[hidden]": "tabs.value() !== value()",
    "[class]": "classes()",
  },
})
class TabsPanel {
  readonly value = input.required<string>({ alias: "appTabsPanel" });
  readonly userClass = input("", { alias: "class" });

  protected readonly tabs = inject(Tabs);
  protected readonly classes = computed(() =>
    cn("outline-none focus-visible:ring-3 focus-visible:ring-ring/50", this.userClass()),
  );

  constructor() {
    // Its tab names it (`aria-controls`) while it is on the page.
    const tabs = this.tabs;
    let listed: string | undefined;
    effect(() => {
      const value = this.value();
      if (value === listed) return;
      const before = listed;
      listed = value;
      tabs.panels.update((panels) => [...panels.filter((each) => each !== before), value]);
    });
    inject(DestroyRef).onDestroy(() =>
      tabs.panels.update((panels) => panels.filter((each) => each !== listed)),
    );
  }
}

export { Tabs, TabsList, TabsPanel, TabsTab };
