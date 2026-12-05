// A short hint beside what the pointer or the focus is on. After the Tooltip
// of affectUI and of beUI (MIT), on the Angular CDK's overlay and focus
// monitor: it opens on hover and on keyboard focus, Escape closes it, and a
// screen reader hears it as the description of what it hangs from.
import { addAriaReferencedId, FocusMonitor, removeAriaReferencedId } from "@angular/cdk/a11y";
import {
  createFlexibleConnectedPositionStrategy,
  createOverlayRef,
  createRepositionScrollStrategy,
  type OverlayRef,
} from "@angular/cdk/overlay";
import { ComponentPortal } from "@angular/cdk/portal";
import { NgTemplateOutlet } from "@angular/common";
import {
  Component,
  computed,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  Injector,
  input,
  TemplateRef,
} from "@angular/core";

import { uniqueId } from "./lib/id";
import { type Placement, positionsOf } from "./lib/placement";

/** The space between the trigger and its hint, in pixels. */
const GUTTER = 6;
/** How long the pointer rests on the trigger before the hint opens, in milliseconds. */
const OPEN_DELAY = 300;

/** The hint itself, which the directive below opens in an overlay. */
@Component({
  selector: "app-tooltip-content",
  imports: [NgTemplateOutlet],
  host: {
    "data-slot": "tooltip-content",
    role: "tooltip",
    "[id]": "id()",
    class:
      "pointer-events-none flex w-fit max-w-64 animate-in items-center gap-1.5 rounded-md bg-foreground px-2 py-1 text-xs text-balance text-background duration-100 fade-in-0 zoom-in-95",
  },
  template: `
    @if (template(); as content) {
      <ng-container [ngTemplateOutlet]="content" />
    } @else {
      {{ content() }}
    }
  `,
})
class TooltipContent {
  readonly content = input.required<string | TemplateRef<unknown>>();
  readonly id = input.required<string>();

  protected readonly template = computed(() => {
    const content = this.content();
    return typeof content === "string" ? undefined : content;
  });
}

/**
 * On what the hint is about: `<button appButton [appTooltip]="t().save">`,
 * or a template for a hint that holds more than words.
 */
@Directive({
  selector: "[appTooltip]",
  host: {
    "(pointerenter)": "rest($event)",
    "(pointerleave)": "hide()",
    "(pointerdown)": "hide()",
  },
})
class Tooltip {
  /** The hint: words, or a template (`<ng-template #hint>`). */
  readonly content = input.required<string | TemplateRef<unknown>>({ alias: "appTooltip" });
  /** Where it opens: over the trigger unless said; it flips where it would not fit. */
  readonly placement = input<Placement>("top");

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly id = uniqueId("tooltip");
  private overlay: OverlayRef | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    // The keyboard's focus opens it at once; a click's focus does not.
    const focus = inject(FocusMonitor);
    const watched = focus.monitor(this.element).subscribe((origin) => {
      if (origin === "keyboard") this.show();
      else if (origin === null) this.hide();
    });
    inject(DestroyRef).onDestroy(() => {
      watched.unsubscribe();
      focus.stopMonitoring(this.element);
      clearTimeout(this.timer);
      this.overlay?.dispose();
    });
  }

  protected rest(event: PointerEvent): void {
    if (event.pointerType === "touch") return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.show(), OPEN_DELAY);
  }

  protected hide(): void {
    clearTimeout(this.timer);
    if (this.overlay?.hasAttached() === true) {
      this.overlay.detach();
      removeAriaReferencedId(this.element, "aria-describedby", this.id);
    }
  }

  private show(): void {
    const overlay = (this.overlay ??= this.create());
    if (overlay.hasAttached()) return;
    const hint = overlay.attach(new ComponentPortal(TooltipContent));
    hint.setInput("content", this.content());
    hint.setInput("id", this.id);
    // Beside what already describes the trigger, if anything does.
    addAriaReferencedId(this.element, "aria-describedby", this.id);
  }

  private create(): OverlayRef {
    const overlay = createOverlayRef(this.injector, {
      positionStrategy: createFlexibleConnectedPositionStrategy(this.injector, this.element)
        .withPositions(positionsOf(this.placement(), GUTTER))
        .withTransformOriginOn('[data-slot="tooltip-content"]')
        .withViewportMargin(4),
      scrollStrategy: createRepositionScrollStrategy(this.injector),
      // The hint never takes the pointer: what it covers can still be clicked.
      panelClass: "pointer-events-none!",
    });
    overlay.keydownEvents().subscribe((event) => {
      if (event.key === "Escape") this.hide();
    });
    return overlay;
  }
}

export { Tooltip, TooltipContent };
