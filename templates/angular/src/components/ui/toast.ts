// A notification that goes away by itself: a title, a line, an action, in
// an info, success, warning or error look, in a corner of the window. It
// stays while the pointer or the focus is on the notifications, and never
// takes the focus. On the Angular CDK: its overlay holds the notifications
// over the page, and its live announcer reads each one to a screen reader as
// it comes.
import { LiveAnnouncer } from "@angular/cdk/a11y";
import {
  createGlobalPositionStrategy,
  createNoopScrollStrategy,
  createOverlayRef,
  type OverlayRef,
} from "@angular/cdk/overlay";
import { TemplatePortal } from "@angular/cdk/portal";
import {
  afterNextRender,
  Component,
  DestroyRef,
  effect,
  inject,
  Injector,
  input,
  signal,
  type TemplateRef,
  untracked,
  viewChild,
  ViewContainerRef,
} from "@angular/core";
import { CircleCheck, CircleX, Info, TriangleExclamationPoint, X } from "lucide";

import { Button } from "./button";
import { Icon } from "./icon";

export type ToastVariant = "info" | "success" | "warning" | "error";

export interface ToastOptions {
  readonly title: string;
  readonly description?: string;
  readonly variant?: ToastVariant;
  /** A button in the notification; pressing it closes the notification too. */
  readonly action?: { readonly label: string; readonly run: () => void };
  /** How long it stays, in milliseconds: 5 seconds unless said; `Infinity` until it is closed. */
  readonly duration?: number;
}

export interface ToastLabels {
  /** What a screen reader calls the notifications. */
  readonly region: string;
  /** The close button of a notification. */
  readonly close: string;
}

interface Toast extends ToastOptions {
  readonly id: number;
  readonly variant: ToastVariant;
  readonly duration: number;
}

/** The notifications in sight at most; a new one pushes the oldest out. */
const MOST = 4;
const DURATION = 5000;
const ICONS = {
  info: Info,
  success: CircleCheck,
  warning: TriangleExclamationPoint,
  error: CircleX,
} as const;
const TONES = {
  info: "text-primary",
  success: "text-success",
  warning: "text-warning",
  error: "text-destructive",
} as const;

let last = 0;
const shown = signal<ReadonlyArray<Toast>>([]);

/** Shows a notification from anywhere in the app; `<app-toaster>` draws them. Returns its id. */
export function toast(options: ToastOptions): number {
  const id = ++last;
  const next: Toast = {
    ...options,
    id,
    variant: options.variant ?? "info",
    duration: options.duration ?? DURATION,
  };
  shown.update((now) => [...now, next].slice(-MOST));
  return id;
}

/** Closes a notification before its time. */
export function dismissToast(id: number): void {
  shown.update((now) => now.filter((each) => each.id !== id));
}

/** How long a notification has left, and the timer counting it down while it runs. */
interface Clock {
  left: number;
  since: number;
  timer: number | undefined;
}

/**
 * Where the notifications show, in the bottom right corner: put one
 * `<app-toaster [labels]="t().ui.toast" />` in the layout, then call `toast()`.
 */
@Component({
  selector: "app-toaster",
  imports: [Button, Icon],
  host: { "data-slot": "toaster", class: "contents" },
  template: `
    <ng-template #stack>
      <section
        data-slot="toaster-region"
        [attr.aria-label]="labels().region"
        class="flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2 empty:hidden"
        (pointerenter)="hold('pointer', true)"
        (pointerleave)="hold('pointer', false)"
        (focusin)="enter($event)"
        (focusout)="leave($event)"
      >
        @for (item of toasts(); track item.id) {
          <div
            data-slot="toast"
            [attr.data-variant]="item.variant"
            class="grid animate-in grid-cols-[auto_1fr_auto] items-start gap-x-3 gap-y-2 rounded-lg bg-popover p-3 pr-2 text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/10 duration-200 fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none"
          >
            <svg [appIcon]="icons[item.variant]" class="mt-0.5 size-4" [class]="tones[item.variant]"></svg>
            <div class="grid gap-0.5">
              <p data-slot="toast-title" class="font-medium wrap-anywhere">{{ item.title }}</p>
              @if (item.description; as line) {
                <p data-slot="toast-description" class="wrap-anywhere text-muted-foreground">
                  {{ line }}
                </p>
              }
            </div>
            <button
              appButton
              variant="ghost"
              size="icon-xs"
              [aria-label]="labels().close"
              [title]="labels().close"
              (click)="close(item.id)"
            >
              <svg [appIcon]="icons.close"></svg>
            </button>
            @if (item.action; as action) {
              <button
                appButton
                variant="outline"
                size="xs"
                class="col-start-2 w-fit"
                (click)="act(item.id, action.run)"
              >
                {{ action.label }}
              </button>
            }
          </div>
        }
      </section>
    </ng-template>
  `,
})
class Toaster {
  readonly labels = input.required<ToastLabels>();

  protected readonly toasts = shown.asReadonly();
  protected readonly icons = { ...ICONS, close: X };
  protected readonly tones = TONES;

  private readonly stack = viewChild.required<TemplateRef<unknown>>("stack");
  private readonly announcer = inject(LiveAnnouncer);
  private readonly clocks = new Map<number, Clock>();
  /** Why the notifications wait: the pointer is over them, or the focus is in them. */
  private readonly holds = new Set<"pointer" | "focus">();
  private overlay: OverlayRef | undefined;
  /** Where the focus was before it came into the notifications, to give it back there. */
  private returnTo: HTMLElement | undefined;

  constructor() {
    const injector = inject(Injector);
    const viewContainer = inject(ViewContainerRef);
    // Over the page, outside the layout: nothing in the page clips the notifications or covers them.
    afterNextRender(() => {
      this.overlay = createOverlayRef(injector, {
        positionStrategy: createGlobalPositionStrategy(injector).bottom("1rem").right("1rem"),
        scrollStrategy: createNoopScrollStrategy(),
      });
      this.overlay.attach(new TemplatePortal(this.stack(), viewContainer));
    });
    effect(() => {
      const toasts = this.toasts();
      untracked(() => this.follow(toasts));
    });
    inject(DestroyRef).onDestroy(() => {
      for (const clock of this.clocks.values()) window.clearTimeout(clock.timer);
      this.overlay?.dispose();
    });
  }

  /** A new notification is read out and starts its countdown; a gone one stops its own. */
  private follow(toasts: ReadonlyArray<Toast>): void {
    // With none left, nothing holds them: the pointer may not have left an emptied corner.
    if (toasts.length === 0) this.holds.clear();
    for (const item of toasts) {
      if (this.clocks.has(item.id)) continue;
      const clock: Clock = { left: item.duration, since: Date.now(), timer: undefined };
      this.clocks.set(item.id, clock);
      if (this.holds.size === 0) this.run(item.id, clock);
      const words = item.description === undefined ? item.title : `${item.title} ${item.description}`;
      void this.announcer.announce(words, item.variant === "error" ? "assertive" : "polite");
    }
    for (const [id, clock] of this.clocks) {
      if (toasts.some((item) => item.id === id)) continue;
      window.clearTimeout(clock.timer);
      this.clocks.delete(id);
    }
  }

  private run(id: number, clock: Clock): void {
    if (!Number.isFinite(clock.left)) return;
    clock.since = Date.now();
    clock.timer = window.setTimeout(() => dismissToast(id), clock.left);
  }

  protected hold(reason: "pointer" | "focus", on: boolean): void {
    const waiting = this.holds.size > 0;
    if (on) this.holds.add(reason);
    else this.holds.delete(reason);
    if (!waiting && this.holds.size > 0) {
      // Every countdown stops where it is…
      for (const clock of this.clocks.values()) {
        if (clock.timer === undefined) continue;
        window.clearTimeout(clock.timer);
        clock.timer = undefined;
        clock.left -= Date.now() - clock.since;
      }
    } else if (waiting && this.holds.size === 0) {
      // …and starts again from there.
      for (const [id, clock] of this.clocks) this.run(id, clock);
    }
  }

  protected enter(event: FocusEvent): void {
    const region = event.currentTarget as HTMLElement;
    const from = event.relatedTarget;
    if (from instanceof HTMLElement && !region.contains(from)) this.returnTo = from;
    this.hold("focus", true);
  }

  protected leave(event: FocusEvent): void {
    const region = event.currentTarget as HTMLElement;
    if (!(event.relatedTarget instanceof Node) || !region.contains(event.relatedTarget)) {
      this.hold("focus", false);
    }
  }

  protected close(id: number): void {
    const overlay = this.overlay?.overlayElement;
    const focused = document.activeElement;
    const held = focused instanceof Node && overlay?.contains(focused) === true;
    dismissToast(id);
    window.setTimeout(() => {
      // The focus was on the notification that went: it goes back where it came from…
      if (held && !overlay?.contains(document.activeElement) && this.returnTo?.isConnected) {
        this.returnTo.focus();
      }
      // …and once it is out of the notifications, the countdowns go on.
      if (!overlay?.contains(document.activeElement)) this.hold("focus", false);
    });
  }

  protected act(id: number, run: () => void): void {
    run();
    this.close(id);
  }
}

export { Toaster };
