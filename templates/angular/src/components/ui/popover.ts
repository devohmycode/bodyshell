// A floating card that opens beside its trigger, for more than a hint: a
// short form, details or a list. On the Angular CDK's overlay and focus
// trap: the focus moves into it and stays there, Escape or a click outside
// closes it, and the focus goes back to its trigger.
import { FocusTrapFactory } from "@angular/cdk/a11y";
import {
  createFlexibleConnectedPositionStrategy,
  createOverlayRef,
  createRepositionScrollStrategy,
  type OverlayRef,
} from "@angular/cdk/overlay";
import { TemplatePortal } from "@angular/cdk/portal";
import {
  afterNextRender,
  computed,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  InjectionToken,
  Injector,
  input,
  model,
  signal,
  TemplateRef,
  untracked,
  ViewContainerRef,
} from "@angular/core";
import { cn } from "cn";

import { uniqueId } from "./lib/id";
import { type Placement, positionsOf } from "./lib/placement";

/** The space between the trigger and its popover, in pixels. */
const GUTTER = 4;

/** What an open popover's parts reach their trigger by. */
const POPOVER = new InjectionToken<PopoverTrigger>("popover");

/**
 * On the button that opens the popover, with the popover's template:
 * `<button appButton [appPopoverTrigger]="share">` and `<ng-template #share>`.
 */
@Directive({
  selector: "[appPopoverTrigger]",
  exportAs: "appPopoverTrigger",
  host: {
    "aria-haspopup": "dialog",
    "[attr.aria-expanded]": "open()",
    "[attr.aria-controls]": "open() ? panelId : null",
    "(click)": "open.set(!open())",
  },
})
class PopoverTrigger {
  readonly content = input.required<TemplateRef<unknown>>({ alias: "appPopoverTrigger" });
  /** Where it opens: under the trigger unless said; it flips where it would not fit. */
  readonly placement = input<Placement>("bottom");
  /** Whether it is open: `[(open)]` follows or sets it. */
  readonly open = model(false);

  readonly panelId = uniqueId("popover");
  /** The ids of the title and of the description inside, which name and describe the popover. */
  readonly titleId = signal<string | undefined>(undefined);
  readonly descriptionId = signal<string | undefined>(undefined);

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly viewContainer = inject(ViewContainerRef);
  private overlay: OverlayRef | undefined;

  constructor() {
    effect(() => {
      const open = this.open();
      untracked(() => (open ? this.show() : this.hide()));
    });
    inject(DestroyRef).onDestroy(() => this.overlay?.dispose());
  }

  private show(): void {
    const overlay = (this.overlay ??= this.create());
    if (overlay.hasAttached()) return;
    const injector = Injector.create({
      providers: [{ provide: POPOVER, useValue: this }],
      parent: this.injector,
    });
    overlay.attach(new TemplatePortal(this.content(), this.viewContainer, undefined, injector));
  }

  private hide(): void {
    const overlay = this.overlay;
    if (overlay === undefined || !overlay.hasAttached()) return;
    const focused = document.activeElement;
    // The focus goes back to the trigger, unless a click took it elsewhere.
    const back = focused === document.body || overlay.overlayElement.contains(focused);
    overlay.detach();
    if (back) this.element.focus();
  }

  private create(): OverlayRef {
    const overlay = createOverlayRef(this.injector, {
      positionStrategy: createFlexibleConnectedPositionStrategy(this.injector, this.element)
        .withPositions(positionsOf(this.placement(), GUTTER))
        .withTransformOriginOn('[data-slot="popover-content"]')
        .withViewportMargin(8),
      scrollStrategy: createRepositionScrollStrategy(this.injector),
    });
    overlay.outsidePointerEvents().subscribe((event) => {
      // A click on the trigger is the trigger's own to answer.
      if (!(event.target instanceof Node) || !this.element.contains(event.target)) {
        this.open.set(false);
      }
    });
    overlay.keydownEvents().subscribe((event) => {
      if (event.key !== "Escape" || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      this.open.set(false);
    });
    return overlay;
  }
}

/** The popover's card, inside its template: `<div appPopoverContent>`. */
@Directive({
  selector: "[appPopoverContent]",
  host: {
    "data-slot": "popover-content",
    role: "dialog",
    tabindex: "-1",
    "[id]": "popover.panelId",
    "[attr.aria-labelledby]": "popover.titleId()",
    "[attr.aria-describedby]": "popover.descriptionId()",
    "[class]": "classes()",
  },
})
class PopoverContent {
  readonly userClass = input("", { alias: "class" });

  protected readonly popover = inject(POPOVER);
  protected readonly classes = computed(() =>
    cn(
      "flex w-72 animate-in flex-col gap-2.5 rounded-lg bg-popover p-2.5 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100 fade-in-0 zoom-in-95",
      this.userClass(),
    ),
  );

  constructor() {
    const card = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // The Tab key stays inside, and the focus moves in, once the card is on the page.
    const trap = inject(FocusTrapFactory).create(card, true);
    afterNextRender(() => {
      trap.attachAnchors();
      void trap.focusInitialElementWhenReady().then((moved) => {
        if (!moved) card.focus();
      });
    });
    inject(DestroyRef).onDestroy(() => trap.destroy());
  }
}

/** The popover's name: a screen reader says it as the popover opens. */
@Directive({
  selector: "[appPopoverTitle]",
  host: { "[id]": "id" },
})
class PopoverTitle {
  protected readonly id = uniqueId("popover-title");

  constructor() {
    const popover = inject(POPOVER);
    popover.titleId.set(this.id);
    inject(DestroyRef).onDestroy(() => popover.titleId.set(undefined));
  }
}

/** What the popover is about, under its title. */
@Directive({
  selector: "[appPopoverDescription]",
  host: { "[id]": "id" },
})
class PopoverDescription {
  protected readonly id = uniqueId("popover-description");

  constructor() {
    const popover = inject(POPOVER);
    popover.descriptionId.set(this.id);
    inject(DestroyRef).onDestroy(() => popover.descriptionId.set(undefined));
  }
}

export { PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger };
