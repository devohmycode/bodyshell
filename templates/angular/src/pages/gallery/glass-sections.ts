// The gallery's Glass tab: the settings every stage of the tab follows, then
// each liquid glass component on a stage of its own, over a backdrop of the
// theme's colours. Loaded when the tab first opens (components-page.ts).
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
} from "@angular/core";
import {
  AlarmClock,
  Archive,
  ArrowLeft,
  Bell,
  Bookmark,
  Check,
  ChevronDown,
  CirclePlus,
  Clock,
  Cloud,
  Copy,
  Download,
  Ellipsis,
  Flag,
  Folder,
  LayoutGrid,
  Mail,
  Moon,
  Pencil,
  Plus,
  Share,
  Sun,
  Sunrise,
  Trash,
  Users,
  Zap,
} from "lucide";

import { Button } from "../../components/ui/button";
import { GlassAccordion, GlassAccordionItem } from "../../components/ui/glass-accordion";
import { GlassAccordionTile, GlassAccordionTiles } from "../../components/ui/glass-accordion-tiles";
import { GlassActionButton } from "../../components/ui/glass-action-button";
import { GlassBadge } from "../../components/ui/glass-badge";
import { GlassButton } from "../../components/ui/glass-button";
import {
  GlassButtonGroup,
  GlassButtonGroupBody,
  GlassButtonGroupItem,
} from "../../components/ui/glass-button-group";
import { GlassCard } from "../../components/ui/glass-card";
import { GlassCheckbox } from "../../components/ui/glass-checkbox";
import { GlassDialog } from "../../components/ui/glass-dialog";
import { GlassDropdownMenu, type GlassMenuItem } from "../../components/ui/glass-dropdown-menu";
import { GlassInput } from "../../components/ui/glass-input";
import { type GlassMenuEntry, GlassMenu } from "../../components/ui/glass-menu";
import { GlassPopover } from "../../components/ui/glass-popover";
import { GlassSearch, type GlassSearchLayer } from "../../components/ui/glass-search";
import { GlassSelect, type GlassSelectOption } from "../../components/ui/glass-select";
import { GlassSlideToConfirm } from "../../components/ui/glass-slide-to-confirm";
import { GlassSlider } from "../../components/ui/glass-slider";
import { GlassConfig, GlassStage, injectGlassStage } from "../../components/ui/glass-stage";
import { GlassSwap } from "../../components/ui/glass-swap";
import { GlassSweep, type GlassSweepColors } from "../../components/ui/glass-sweep";
import { GlassSwitch } from "../../components/ui/glass-switch";
import { GlassTabs } from "../../components/ui/glass-tabs";
import { GlassToaster } from "../../components/ui/glass-toast";
import { Icon } from "../../components/ui/icon";
import { uniqueId } from "../../components/ui/lib/id";
import { type LensPreset, type LensSettings, LENS_PRESETS } from "../../components/ui/lib/glass/lens";
import { clamp, SPR, spring, step, type SwapTempo } from "../../components/ui/lib/glass/motion";
import type { Part, Stage } from "../../components/ui/lib/glass/stage";
import { Radio, RadioGroup } from "../../components/ui/radio-group";
import { Slider } from "../../components/ui/slider";
import { language, t } from "../../i18n/index";
import { Caption, Section } from "./parts";

/** A simulated action: it takes a moment, then succeeds. */
const simulate = () => new Promise<void>((resolve) => setTimeout(resolve, 1400));

/** What the glass lies over: a faint grid on the muted colour, and the shapes inside. */
@Directive({
  selector: "[appGlassBackdrop]",
  host: {
    "aria-hidden": "true",
    class:
      "absolute inset-0 bg-muted bg-[linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] bg-size-[32px_32px] bg-center",
  },
})
class GlassBackdrop {}

/**
 * Carries the pair of buttons over its stage, on a spring, as the kit's demo does: dragged when "Move the
 * pair" is on, or sent by the arrow keys (Shift for longer steps). It steps before the buttons, so their
 * glass follows them in the same frame.
 */
class PairPart implements Part {
  readonly stage: Stage;
  element: HTMLElement | null = null;
  readonly x = spring();
  readonly y = spring();
  /** Where the pair goes: how far from where the layout puts it. */
  goal: [number, number] = [0, 0];

  constructor(stage: Stage) {
    this.stage = stage;
  }

  /** Sends the pair towards an offset from its place in the layout, kept inside the stage. */
  aim(x: number, y: number): void {
    const element = this.element;
    if (element === null) return;
    const rect = this.stage.rectOf(element);
    const left = rect.x - this.x.v;
    const middle = rect.y - this.y.v + rect.h / 2;
    this.goal = [clamp(x, 12 - left, this.stage.width - 12 - left - rect.w), clamp(y, 48 - middle, this.stage.height - 48 - middle)];
    this.stage.mark();
  }

  step(dt: number): boolean {
    const across = step(this.x, this.goal[0], ...SPR.move, dt, 0.02);
    const down = step(this.y, this.goal[1], ...SPR.move, dt, 0.02);
    if (this.element) this.element.style.translate = `${this.x.v.toFixed(2)}px ${this.y.v.toFixed(2)}px`;
    return across || down;
  }

  place(): void {}

  shapes(): void {}

  resize(): void {
    this.aim(...this.goal);
  }
}

const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** The pair's holder on its stage: see PairPart. `home` counts the presses of "Put the buttons back". */
@Component({
  selector: "app-gallery-glass-pair-mover",
  host: {
    "data-glass-skip": "",
    class: "relative z-2 flex items-center gap-2.5",
  },
  template: `<ng-content />`,
})
class PairMover {
  readonly move = input(false);
  readonly home = input(0);

  constructor() {
    const stage = injectGlassStage();
    const root = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const part = new PairPart(stage);
    let remove: (() => void) | null = null;
    let grab: { id: number; x: number; y: number; from: readonly [number, number]; dragged: boolean } | null = null;
    let swallow = false;
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || !(event.target instanceof Element) || event.target.closest("button") === null) return;
      grab = { id: event.pointerId, x: event.clientX, y: event.clientY, from: [...part.goal], dragged: false };
      swallow = false;
    };
    const drag = (event: PointerEvent) => {
      if (grab === null || event.pointerId !== grab.id || !this.move()) return;
      const dx = event.clientX - grab.x;
      const dy = event.clientY - grab.y;
      if (!grab.dragged && Math.hypot(dx, dy) > 5) grab.dragged = true;
      if (grab.dragged) part.aim(grab.from[0] + dx, grab.from[1] + dy);
    };
    const up = (event: PointerEvent) => {
      if (grab === null || event.pointerId !== grab.id) return;
      swallow = grab.dragged;
      grab = null;
    };
    // A button carried along is not pressed when let go.
    const click = (event: MouseEvent) => {
      if (!swallow) return;
      swallow = false;
      event.preventDefault();
      event.stopPropagation();
    };
    const keys = (event: KeyboardEvent) => {
      const way = ARROWS[event.key];
      if (way === undefined) return;
      event.preventDefault();
      const by = event.shiftKey ? 72 : 24;
      part.aim(part.goal[0] + way[0] * by, part.goal[1] + way[1] * by);
    };
    afterNextRender(() => {
      part.element = root;
      remove = stage.add(part, true);
      root.addEventListener("pointerdown", down);
      root.addEventListener("pointermove", drag);
      root.addEventListener("pointerup", up);
      root.addEventListener("pointercancel", up);
      root.addEventListener("click", click, true);
      root.addEventListener("keydown", keys);
    });
    effect(() => {
      if (this.home() > 0) part.aim(0, 0);
    });
    inject(DestroyRef).onDestroy(() => {
      remove?.();
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("pointermove", drag);
      root.removeEventListener("pointerup", up);
      root.removeEventListener("pointercancel", up);
      root.removeEventListener("click", click, true);
      root.removeEventListener("keydown", keys);
      root.style.translate = "";
      part.element = null;
    });
  }
}

/** The two glass buttons: the wide one's label and the round one's icon change when pressed, then come back. */
@Component({
  selector: "app-gallery-glass-button-demo",
  imports: [Caption, GlassBackdrop, GlassButton, GlassStage, GlassSwap, Icon, PairMover],
  host: { class: "contents" },
  template: `
    <app-glass-stage class="flex h-80 items-center justify-center rounded-lg border">
      <div appGlassBackdrop>
        <div class="absolute top-[12%] left-[8%] size-28 rounded-full bg-chart-1"></div>
        <div class="absolute top-[52%] left-[30%] h-24 w-40 -rotate-12 rounded-2xl bg-chart-2"></div>
        <div class="absolute top-[14%] right-[10%] size-32 rounded-3xl bg-chart-3"></div>
        <div class="absolute right-[22%] bottom-[10%] size-20 rounded-full bg-chart-4"></div>
        <div class="absolute bottom-[8%] left-[6%] h-10 w-24 rounded-md bg-foreground"></div>
      </div>
      <app-gallery-glass-pair-mover [move]="move()" [home]="home()">
        <!-- @bodyshell-example glass-button glass-swap -->
        <button appGlassButton class="h-16 w-50" (click)="answer(0)">
          <app-glass-swap
            [text]="done()[0] ? t().gallery.glassDemo.button.done : t().gallery.glassDemo.button.rest"
          />
        </button>
        <button
          appGlassButton
          class="size-16 px-0"
          [attr.aria-label]="done()[1] ? t().gallery.glassDemo.button.added : t().gallery.glassDemo.button.add"
          (click)="answer(1)"
        >
          <app-glass-swap [swapKey]="done()[1] ? 'check' : 'plus'">
            @if (done()[1]) {
              <svg [appIcon]="icons.check"></svg>
            } @else {
              <svg [appIcon]="icons.plus"></svg>
            }
          </app-glass-swap>
        </button>
        <!-- @bodyshell-example-end -->
      </app-gallery-glass-pair-mover>
    </app-glass-stage>
    <p appGalleryCaption>
      {{ t().gallery.glassDemo.button.caption }} {{ t().gallery.glassDemo.button.count(count()) }}
    </p>
  `,
})
class ButtonDemo {
  readonly move = input(false);
  readonly home = input(0);

  protected readonly t = t;
  protected readonly icons = { check: Check, plus: Plus };
  protected readonly count = signal(0);
  protected readonly done = signal<readonly [boolean, boolean]>([false, false]);
  private readonly timers: number[] = [];

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach((timer) => clearTimeout(timer)));
  }

  protected answer(which: 0 | 1): void {
    this.count.update((value) => value + 1);
    this.done.update((value) => (which === 0 ? [true, value[1]] : [value[0], true]));
    clearTimeout(this.timers[which]);
    this.timers[which] = window.setTimeout(
      () => this.done.update((value) => (which === 0 ? [false, value[1]] : [value[0], false])),
      1600,
    );
  }
}

const RANGES = ["day", "week", "month", "year"] as const;
type Range = (typeof RANGES)[number];

/** The figure over the tabs changes letter by letter with the range chosen. */
@Component({
  selector: "app-gallery-glass-tabs-demo",
  imports: [GlassBackdrop, GlassStage, GlassSwap, GlassTabs],
  host: { class: "contents" },
  template: `
    <app-glass-stage class="flex h-[270px] items-center justify-center rounded-lg border">
      <div appGlassBackdrop>
        <div class="absolute top-6 left-[10%] h-16 w-28 rounded-full bg-chart-5"></div>
        <div class="absolute right-[12%] bottom-8 size-20 rotate-12 rounded-2xl bg-chart-1"></div>
      </div>
      <div class="relative flex flex-col items-center gap-4">
        <div data-glass-skip="" class="relative z-2 grid justify-items-center gap-1 text-foreground">
          <p class="flex items-baseline gap-1.5">
            <app-glass-swap
              class="text-5xl leading-none font-semibold tabular-nums"
              [text]="t().gallery.glassDemo.tabs.figures[range()]"
            />
            <span class="text-xl font-medium text-muted-foreground">{{
              t().gallery.glassDemo.tabs.unit
            }}</span>
          </p>
          <p class="text-sm text-muted-foreground">{{ t().gallery.glassDemo.tabs.distance[range()] }}</p>
        </div>
        <!-- @bodyshell-example glass-tabs -->
        <app-glass-tabs
          [label]="t().gallery.glassDemo.tabs.label"
          [options]="options()"
          [value]="range()"
          (valueChange)="pick($event)"
        />
        <!-- @bodyshell-example-end -->
      </div>
    </app-glass-stage>
  `,
})
class TabsDemo {
  protected readonly t = t;
  protected readonly range = signal<Range>("week");
  protected readonly options = computed(() =>
    RANGES.map((value) => ({ value, label: t().gallery.glassDemo.tabs[value] })),
  );

  protected pick(value: string | undefined): void {
    const next = RANGES.find((entry) => entry === value);
    if (next) this.range.set(next);
  }
}

/** The capsules behind the cards, in two rows that start on different colours. */
const CAPSULES = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-5", "bg-chart-4", "bg-chart-7"];
const CAPSULE_ROWS = [
  "absolute left-0 flex gap-3 bottom-[calc(50%+6px)]",
  "absolute left-0 flex gap-3 top-[calc(50%+6px)]",
].map((row, index) => ({
  row,
  capsules: Array.from(
    { length: 16 },
    (_, at) => `h-24 w-12 shrink-0 rounded-full ${CAPSULES[(at + index * 3) % CAPSULES.length]}`,
  ),
}));

/** The two cards: the weather and today's agenda (the second shows on a wide stage only). */
@Component({
  selector: "app-gallery-glass-card-demo",
  imports: [Caption, GlassBackdrop, GlassCard, GlassStage, Icon],
  host: { class: "contents" },
  template: `
    <!-- @bodyshell-example glass-card -->
    <app-glass-stage class="flex h-75 items-center justify-center gap-5 rounded-lg border">
      <div appGlassBackdrop>
        @for (line of rows; track $index) {
          <div [class]="line.row">
            @for (capsule of line.capsules; track $index) {
              <div [class]="capsule"></div>
            }
          </div>
        }
        <div class="absolute inset-y-0 left-0 w-[10%] bg-linear-to-r from-muted to-transparent"></div>
        <div class="absolute inset-y-0 right-0 w-[10%] bg-linear-to-l from-muted to-transparent"></div>
      </div>
      <app-glass-card role="group" class="size-44 p-4" [attr.aria-label]="t().gallery.glassDemo.card.weather">
        <p class="text-[13px] font-semibold">{{ t().gallery.glassDemo.card.city }}</p>
        <p class="mt-1 text-[44px] leading-none font-light tracking-tighter">
          {{ t().gallery.glassDemo.card.temperature }}
        </p>
        <p class="mt-auto flex flex-col gap-1 text-xs font-semibold">
          <svg [appIcon]="icons.cloud" class="size-4"></svg>
          {{ t().gallery.glassDemo.card.sky }}
        </p>
        <p class="text-xs font-semibold text-muted-foreground">{{ t().gallery.glassDemo.card.range }}</p>
      </app-glass-card>
      <app-glass-card
        role="group"
        class="h-44 w-64 gap-1.5 p-5 max-[560px]:hidden"
        [attr.aria-label]="t().gallery.glassDemo.card.today"
      >
        <p class="text-sm font-semibold text-destructive">{{ weekday() }}</p>
        <p class="text-[34px] leading-none font-semibold tracking-tighter">{{ day }}</p>
        @for (item of agenda(); track $index) {
          <div class="mt-1 flex gap-2">
            <i [class]="item.mark"></i>
            <span>
              <b class="block text-[13px] leading-snug font-semibold">{{ item.title }}</b>
              <small class="block text-[11px] leading-snug font-medium text-muted-foreground">{{
                item.when
              }}</small>
            </span>
          </div>
        }
      </app-glass-card>
    </app-glass-stage>
    <!-- @bodyshell-example-end -->
    <p appGalleryCaption>{{ t().gallery.glassDemo.card.caption }}</p>
  `,
})
class CardDemo {
  protected readonly t = t;
  protected readonly icons = { cloud: Cloud };
  protected readonly rows = CAPSULE_ROWS;
  private readonly now = new Date();
  protected readonly day = this.now.getDate();
  protected readonly weekday = computed(() => this.now.toLocaleDateString(language(), { weekday: "long" }));
  protected readonly agenda = computed(() => [
    {
      title: t().gallery.glassDemo.card.review,
      when: t().gallery.glassDemo.card.reviewWhen,
      mark: "w-1 shrink-0 rounded-sm bg-chart-1",
    },
    {
      title: t().gallery.glassDemo.card.launch,
      when: t().gallery.glassDemo.card.launchWhen,
      mark: "w-1 shrink-0 rounded-sm bg-chart-2",
    },
  ]);
}

/** A field and its button: subscribe with a wrong address and the field shakes. */
@Component({
  selector: "app-gallery-glass-input-demo",
  imports: [Caption, GlassBackdrop, GlassButton, GlassInput, GlassStage, GlassSwap, Icon],
  host: { class: "contents" },
  template: `
    <!-- @bodyshell-example glass-input -->
    <app-glass-stage class="flex h-[270px] items-center justify-center rounded-lg border">
      <div appGlassBackdrop>
        <div class="absolute top-6 left-[12%] size-16 rounded-full bg-chart-1"></div>
        <div class="absolute right-[10%] bottom-8 h-12 w-28 rounded-full bg-chart-4"></div>
      </div>
      <form novalidate class="flex w-[min(330px,100%-32px)] items-center gap-2" (submit)="subscribe($event)">
        <app-glass-input
          class="flex-1"
          name="email"
          type="email"
          required
          autocomplete="email"
          [label]="t().gallery.glassDemo.input.label"
          [placeholder]="t().gallery.glassDemo.input.placeholder"
          [clearLabel]="t().gallery.glassDemo.input.clear"
          [invalidMessage]="invalid"
          (input)="done.set(false)"
        >
          <svg [appIcon]="icons.mail"></svg>
        </app-glass-input>
        <button appGlassButton type="submit" class="h-10 min-w-0 px-4 text-sm" [cover]="0.6">
          <app-glass-swap
            [text]="done() ? t().gallery.glassDemo.input.subscribed : t().gallery.glassDemo.input.subscribe"
          />
        </button>
      </form>
    </app-glass-stage>
    <!-- @bodyshell-example-end -->
    <p appGalleryCaption>{{ t().gallery.glassDemo.input.caption }}</p>
  `,
})
class InputDemo {
  protected readonly t = t;
  protected readonly icons = { mail: Mail };
  protected readonly done = signal(false);
  protected readonly invalid = (validity: ValidityState) =>
    validity.valueMissing ? t().gallery.glassDemo.input.missing : t().gallery.glassDemo.input.invalid;

  protected subscribe(event: SubmitEvent): void {
    event.preventDefault();
    const form = event.currentTarget;
    const field = form instanceof HTMLFormElement ? form.elements.namedItem("email") : null;
    if (field instanceof HTMLInputElement && field.checkValidity()) this.done.set(true);
  }
}

/** The look of the dialog's two buttons. */
const CHOICE =
  "h-12 flex-[1_1_calc(50%-5px)] cursor-pointer rounded-full border-0 px-5 text-[15px] leading-none font-semibold transition-[background-color,scale,filter] duration-150 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-97 motion-reduce:active:scale-100";

/** A board's name, renamed in a dialog. */
@Component({
  selector: "app-gallery-glass-dialog-demo",
  imports: [Caption, GlassBackdrop, GlassDialog, GlassStage, GlassSwap, Icon],
  host: { class: "contents" },
  template: `
    <!-- @bodyshell-example glass-dialog -->
    <app-glass-stage class="flex h-[270px] items-center justify-center rounded-lg border">
      <div appGlassBackdrop>
        <div class="absolute top-8 left-[14%] h-20 w-32 -rotate-6 rounded-2xl bg-chart-2"></div>
        <div class="absolute right-[12%] bottom-6 size-20 rounded-full bg-chart-3"></div>
      </div>
      <app-glass-dialog
        [open]="open()"
        (openChange)="toggle($event)"
        [title]="t().gallery.glassDemo.dialog.title"
        [description]="t().gallery.glassDemo.dialog.description"
      >
        <svg trigger [appIcon]="icons.pencil"></svg>
        <app-glass-swap trigger [text]="shown()" />
        <form class="contents" (submit)="save($event)">
          <input
            name="name"
            required
            [attr.aria-label]="t().gallery.glassDemo.dialog.field"
            [value]="draft()"
            (input)="typed($event)"
            class="-mx-2 h-12 rounded-full border-0 bg-foreground/8 px-5 text-inherit outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
          <div class="-mx-2 mt-2.5 flex flex-wrap-reverse gap-2.5">
            <button type="button" data-glass-close="" [class]="looks.cancel" (click)="open.set(false)">
              {{ t().gallery.glassDemo.dialog.cancel }}
            </button>
            <button type="submit" data-glass-close="" [class]="looks.save">
              {{ t().gallery.glassDemo.dialog.save }}
            </button>
          </div>
        </form>
      </app-glass-dialog>
    </app-glass-stage>
    <!-- @bodyshell-example-end -->
    <p appGalleryCaption>{{ t().gallery.glassDemo.dialog.caption }}</p>
  `,
})
class DialogDemo {
  protected readonly t = t;
  protected readonly icons = { pencil: Pencil };
  protected readonly looks = {
    cancel: `${CHOICE} bg-foreground/10 text-foreground hover:bg-foreground/15`,
    save: `${CHOICE} bg-primary text-primary-foreground hover:brightness-95`,
  };
  protected readonly open = signal(false);
  private readonly name = signal<string | null>(null);
  /** The field's text: the board's name again each time the dialog opens. */
  protected readonly draft = signal("");
  protected readonly shown = computed(() => this.name() ?? t().gallery.glassDemo.dialog.name);

  protected toggle(open: boolean): void {
    if (open) this.draft.set(this.shown());
    this.open.set(open);
  }

  protected typed(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.draft.set(event.target.value);
  }

  protected save(event: SubmitEvent): void {
    event.preventDefault();
    const value = this.draft().trim();
    if (!value) return;
    this.name.set(value);
    this.open.set(false);
  }
}

/** A delivery speed, one of them closed today. */
@Component({
  selector: "app-gallery-glass-select-demo",
  imports: [Caption, GlassBackdrop, GlassSelect, GlassStage],
  host: { class: "contents" },
  template: `
    <!-- @bodyshell-example glass-select -->
    <app-glass-stage class="flex h-[330px] items-start justify-center rounded-lg border pt-11">
      <div appGlassBackdrop>
        <div class="absolute bottom-8 left-[10%] size-24 rounded-full bg-chart-5"></div>
        <div class="absolute top-[40%] right-[8%] h-16 w-36 rotate-12 rounded-2xl bg-chart-1"></div>
      </div>
      <app-glass-select
        [label]="t().gallery.glassDemo.select.label"
        [placeholder]="t().gallery.glassDemo.select.placeholder"
        [options]="options()"
      />
    </app-glass-stage>
    <!-- @bodyshell-example-end -->
    <p appGalleryCaption>{{ t().gallery.glassDemo.select.caption }}</p>
  `,
})
class SelectDemo {
  protected readonly t = t;
  protected readonly options = computed<GlassSelectOption[]>(() => [
    { value: "standard", label: t().gallery.glassDemo.select.standard },
    { value: "express", label: t().gallery.glassDemo.select.express },
    { value: "same-day", label: t().gallery.glassDemo.select.sameDay },
    { value: "pickup", label: t().gallery.glassDemo.select.pickup, disabled: true },
  ]);
}

/** A menu of actions on a board. */
@Component({
  selector: "app-gallery-glass-dropdown-demo",
  imports: [Caption, GlassBackdrop, GlassDropdownMenu, GlassStage, GlassSwap, Icon],
  host: { class: "contents" },
  template: `
    <!-- @bodyshell-example glass-dropdown-menu -->
    <app-glass-stage class="flex h-[330px] items-center justify-center rounded-lg border">
      <div appGlassBackdrop>
        <div class="absolute top-6 right-[14%] size-20 rounded-full bg-chart-2"></div>
        <div class="absolute bottom-6 left-[12%] h-14 w-32 rounded-full bg-chart-7"></div>
      </div>
      <app-glass-dropdown-menu [label]="t().gallery.glassDemo.dropdown.options" [items]="items()">
        <app-glass-swap [text]="t().gallery.glassDemo.dropdown.options" />
        <svg [appIcon]="icons.chevron" class="text-muted-foreground"></svg>
      </app-glass-dropdown-menu>
    </app-glass-stage>
    <!-- @bodyshell-example-end -->
    <p appGalleryCaption>{{ t().gallery.glassDemo.dropdown.caption }}</p>
  `,
})
class DropdownDemo {
  protected readonly t = t;
  protected readonly icons = { chevron: ChevronDown };
  protected readonly items = computed<GlassMenuItem[]>(() => [
    { label: t().gallery.glassDemo.dropdown.rename, icon: Pencil },
    { label: t().gallery.glassDemo.dropdown.duplicate, icon: Copy },
    { label: t().gallery.glassDemo.dropdown.share, icon: Share },
    "separator",
    { label: t().gallery.glassDemo.dropdown.delete, icon: Trash, danger: true },
  ]);
}

const TIMES = ["hour", "tonight", "tomorrow"] as const;
type Time = (typeof TIMES)[number];

/** A reminder: the time picked becomes the button's label. */
@Component({
  selector: "app-gallery-glass-popover-demo",
  imports: [Caption, GlassBackdrop, GlassPopover, GlassStage, GlassSwap, Icon],
  host: { class: "contents" },
  template: `
    <!-- @bodyshell-example glass-popover -->
    <app-glass-stage class="flex h-[330px] items-center justify-center rounded-lg border">
      <div appGlassBackdrop>
        <div class="absolute top-8 left-[10%] size-24 rotate-12 rounded-3xl bg-chart-4"></div>
        <div class="absolute right-[10%] bottom-10 size-16 rounded-full bg-chart-1"></div>
      </div>
      <app-glass-popover
        [title]="t().gallery.glassDemo.popover.remind"
        [description]="t().gallery.glassDemo.popover.description"
      >
        <svg trigger [appIcon]="icons.alarm"></svg>
        <app-glass-swap trigger [text]="said()" />
        <div class="flex flex-col items-start gap-1.5">
          @for (time of times; track time) {
            <button
              type="button"
              data-glass-close=""
              (click)="when.set(time)"
              class="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border-0 bg-foreground/10 px-4 text-sm leading-none font-semibold text-foreground transition-[background-color,scale] duration-150 outline-none hover:bg-foreground/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-97 motion-reduce:active:scale-100 [&_svg]:size-4"
            >
              <svg [appIcon]="icons[time]"></svg>
              {{ t().gallery.glassDemo.popover[time] }}
            </button>
          }
        </div>
      </app-glass-popover>
    </app-glass-stage>
    <!-- @bodyshell-example-end -->
    <p appGalleryCaption>{{ t().gallery.glassDemo.popover.caption }}</p>
  `,
})
class PopoverDemo {
  protected readonly t = t;
  protected readonly times = TIMES;
  protected readonly icons = { alarm: AlarmClock, hour: Clock, tonight: Moon, tomorrow: Sunrise };
  protected readonly when = signal<Time | null>(null);
  protected readonly said = computed(() => {
    const when = this.when();
    return when ? t().gallery.glassDemo.popover[when] : t().gallery.glassDemo.popover.remind;
  });
}

/** A menu of what to do with a track, with a submenu of where to move it. */
@Component({
  selector: "app-gallery-glass-menu-demo",
  imports: [Caption, GlassBackdrop, GlassMenu, GlassStage, Icon],
  host: { class: "contents" },
  template: `
    <!-- @bodyshell-example glass-menu -->
    <app-glass-stage class="flex h-[370px] items-start justify-center rounded-lg border pt-11">
      <div appGlassBackdrop>
        <div class="absolute top-[30%] left-[8%] h-24 w-40 -rotate-6 rounded-2xl bg-chart-3"></div>
        <div class="absolute right-[8%] bottom-8 size-24 rounded-full bg-chart-5"></div>
      </div>
      <app-glass-menu [label]="t().gallery.glassDemo.menu.more" [items]="items()">
        <svg [appIcon]="icons.more"></svg>
      </app-glass-menu>
    </app-glass-stage>
    <!-- @bodyshell-example-end -->
    <p appGalleryCaption>{{ t().gallery.glassDemo.menu.caption }}</p>
  `,
})
class MenuDemo {
  protected readonly t = t;
  protected readonly icons = { more: Ellipsis };
  protected readonly items = computed<GlassMenuEntry[]>(() => [
    { label: t().gallery.glassDemo.menu.save, icon: Bookmark },
    { label: t().gallery.glassDemo.menu.share, icon: Share },
    { label: t().gallery.glassDemo.menu.download, icon: Download },
    {
      label: t().gallery.glassDemo.menu.move,
      icon: Folder,
      items: [
        { label: t().gallery.glassDemo.menu.favourites },
        { label: t().gallery.glassDemo.menu.archive },
        { label: t().gallery.glassDemo.menu.newFolder },
      ],
    },
    "separator",
    { label: t().gallery.glassDemo.menu.delete, icon: Trash, danger: true },
  ]);
}

/** A search over four layers: apps, files, people and actions. */
@Component({
  selector: "app-gallery-glass-search-demo",
  imports: [Caption, GlassBackdrop, GlassSearch, GlassStage],
  host: { class: "contents" },
  template: `
    <!-- @bodyshell-example glass-search -->
    <app-glass-stage class="flex h-[330px] items-start justify-center rounded-lg border pt-11">
      <div appGlassBackdrop>
        <div class="absolute bottom-10 left-[16%] size-20 rounded-full bg-chart-1"></div>
        <div class="absolute right-[12%] bottom-6 h-24 w-36 rotate-6 rounded-3xl bg-chart-2"></div>
      </div>
      <app-glass-search
        [layers]="layers()"
        [label]="t().gallery.glassDemo.search.label"
        [placeholder]="placeholder()"
        [resultsLabel]="t().gallery.glassDemo.search.results"
        [emptyText]="t().gallery.glassDemo.search.none"
        (run)="opened.set($event.item.label)"
      />
    </app-glass-stage>
    <!-- @bodyshell-example-end -->
    <p appGalleryCaption>{{ t().gallery.glassDemo.search.caption }}</p>
  `,
})
class SearchDemo {
  protected readonly t = t;
  protected readonly opened = signal<string | null>(null);
  protected readonly placeholder = computed(() => {
    const opened = this.opened();
    return opened ? t().gallery.glassDemo.search.opened(opened) : t().gallery.glassDemo.search.placeholder;
  });
  protected readonly layers = computed<GlassSearchLayer[]>(() => [
    {
      value: "apps",
      label: t().gallery.glassDemo.search.apps,
      icon: LayoutGrid,
      items: t().gallery.glassDemo.search.appItems.map((label) => ({ label })),
    },
    {
      value: "files",
      label: t().gallery.glassDemo.search.files,
      icon: Folder,
      items: t().gallery.glassDemo.search.fileItems,
    },
    {
      value: "people",
      label: t().gallery.glassDemo.search.people,
      icon: Users,
      items: t().gallery.glassDemo.search.peopleItems,
    },
    {
      value: "actions",
      label: t().gallery.glassDemo.search.actions,
      icon: Zap,
      items: t().gallery.glassDemo.search.actionItems.map((label) => ({ label })),
    },
  ]);
}

/** Toasts that arrive on the stage when the button is pressed. */
@Component({
  selector: "app-gallery-glass-toast-demo",
  imports: [Caption, GlassBackdrop, GlassButton, GlassStage, GlassToaster, Icon],
  host: { class: "contents" },
  template: `
    <!-- @bodyshell-example glass-toast -->
    <app-glass-stage class="flex h-[430px] items-end justify-center rounded-lg border pb-7">
      <div appGlassBackdrop>
        <div class="absolute top-[20%] left-[8%] size-28 rounded-full bg-chart-3"></div>
        <div class="absolute right-[6%] bottom-[30%] h-20 w-40 -rotate-12 rounded-2xl bg-chart-4"></div>
      </div>
      <button appGlassButton class="h-12 px-[22px] text-[15px] [&_svg]:size-4" [cover]="0.6" (click)="notify(toaster)">
        <svg [appIcon]="icons.bell"></svg>
        {{ t().gallery.glassDemo.toast.notify }}
      </button>
      <app-glass-toaster #toaster [label]="t().gallery.glassDemo.toast.region" [labels]="t().gallery.glassDemo.toast" />
    </app-glass-stage>
    <!-- @bodyshell-example-end -->
    <p appGalleryCaption>{{ t().gallery.glassDemo.toast.caption }}</p>
  `,
})
class ToastDemo {
  protected readonly t = t;
  protected readonly icons = { bell: Bell };
  private next = 0;

  protected notify(toaster: GlassToaster): void {
    const items = t().gallery.glassDemo.toast.items;
    const item = items[this.next++ % items.length];
    if (item) toaster.notify({ title: item.title, description: item.text, action: { label: item.action } });
  }
}

/** The wave's colours: the theme's success colour, deep to pale. */
const SUCCESS: GlassSweepColors = [
  "color-mix(in oklab, var(--success) 70%, black)",
  "var(--success)",
  "color-mix(in oklab, var(--success) 55%, white)",
  "color-mix(in oklab, var(--success) 25%, white)",
];

type Payment = "idle" | "paying" | "paid";

/** A payment: the stage turns to its receipt, and back to the order from the top. */
@Component({
  selector: "app-gallery-glass-sweep-demo",
  imports: [Caption, GlassBackdrop, GlassStage, GlassSwap, GlassSweep],
  host: { class: "contents" },
  template: `
    <!-- @bodyshell-example glass-sweep -->
    <app-glass-stage class="flex h-75 items-end justify-center rounded-lg border pb-10">
      <div appGlassBackdrop></div>
      <div class="absolute inset-x-0 top-14 flex flex-col items-center gap-1.5 text-foreground">
        @if (phase() === "paid") {
          <p class="text-[52px] leading-none font-bold tracking-[-.03em] text-success">
            {{ t().gallery.glassDemo.sweep.paid }}
          </p>
        } @else {
          <p class="text-[52px] leading-none font-bold tracking-[-.03em]">{{ t().gallery.glassDemo.sweep.price }}</p>
          <p class="text-[15px] text-muted-foreground">{{ t().gallery.glassDemo.sweep.order }}</p>
        }
      </div>
      @if (phase() === "paid" && settled()) {
        <button
          type="button"
          data-glass-skip=""
          (click)="back(sweep)"
          class="absolute top-[120px] left-1/2 z-2 -translate-x-1/2 cursor-pointer border-0 bg-transparent px-2 py-1 text-[15px] text-primary underline outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {{ t().gallery.glassDemo.sweep.back }}
        </button>
      }
      <app-glass-sweep
        #sweep
        [colors]="colors"
        [aria-disabled]="phase() === 'paid'"
        [action]="pay"
        (turn)="phase.set('paid')"
        (settled)="settled.set(true)"
      >
        <app-glass-swap [text]="word()" />
      </app-glass-sweep>
    </app-glass-stage>
    <!-- @bodyshell-example-end -->
    <p appGalleryCaption>{{ t().gallery.glassDemo.sweep.caption }}</p>
  `,
})
class SweepDemo {
  protected readonly t = t;
  protected readonly colors = SUCCESS;
  protected readonly phase = signal<Payment>("idle");
  protected readonly settled = signal(false);
  protected readonly word = computed(() => {
    const phase = this.phase();
    return phase === "idle"
      ? t().gallery.glassDemo.sweep.pay
      : phase === "paying"
        ? t().gallery.glassDemo.sweep.paying
        : t().gallery.glassDemo.sweep.paid;
  });

  protected readonly pay = () => {
    this.phase.set("paying");
    return simulate();
  };

  protected back(sweep: GlassSweep): void {
    this.settled.set(false);
    void sweep.turn({ from: "top", work: 300, change: () => this.phase.set("idle") });
  }
}

type Drag = "pull" | "move";

/** The look of every stage of the tab: a preset, or the settings moved from it. */
interface Look {
  readonly preset: LensPreset | null;
  readonly lens: LensSettings;
}

/** The lens settings the panel offers, with their bounds and steps. */
const LENS_SLIDERS = [
  ["bend", 0, 48, 1],
  ["mag", 0, 0.6, 0.01],
  ["disp", 0, 1, 0.01],
  ["frost", 0, 14, 0.5],
  ["tint", 0, 0.8, 0.01],
  ["bevel", 4, 34, 1],
] as const satisfies ReadonlyArray<readonly [keyof LensSettings, number, number, number]>;

const PRESETS = ["clear", "frosted", "thick"] as const satisfies ReadonlyArray<LensPreset>;

/** How a lens setting is written beside its name, in the language in use. */
function shown(key: keyof LensSettings, value: number): string {
  if (key === "mag") return t().gallery.glassDemo.settings.times(value);
  if (key === "disp" || key === "tint") return t().gallery.glassDemo.settings.percent(value);
  if (key === "frost" && value === 0) return t().gallery.glassDemo.settings.off;
  return t().gallery.glassDemo.settings.pixels(value);
}

/** The settings of every stage of the tab: the lens, what a held glass does, the tempo of labels. */
@Component({
  selector: "app-gallery-glass-settings",
  imports: [Button, Radio, RadioGroup, Slider],
  host: { class: "grid gap-5" },
  template: `
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h3 class="text-sm font-semibold" [id]="ids.lens">{{ t().gallery.glassDemo.settings.lens }}</h3>
      <div
        appRadioGroup
        orientation="horizontal"
        [attr.aria-labelledby]="ids.lens"
        [value]="look().preset ?? ''"
        (valueChange)="choose($event)"
      >
        @for (preset of presets; track preset) {
          <app-radio [value]="preset">{{ t().gallery.glassDemo.settings.presets[preset] }}</app-radio>
        }
      </div>
    </div>
    <div class="grid gap-x-8 gap-y-4 sm:grid-cols-2">
      @for (setting of sliders; track setting.key) {
        <app-slider
          [min]="setting.min"
          [max]="setting.max"
          [step]="setting.step"
          [format]="setting.format"
          [value]="look().lens[setting.key]"
          (valueChange)="set(setting.key, $event)"
          >{{ t().gallery.glassDemo.settings[setting.key] }}</app-slider
        >
      }
    </div>
    <div class="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
      <h3 class="text-sm font-semibold" [id]="ids.drag">{{ t().gallery.glassDemo.settings.drag }}</h3>
      <div class="flex flex-wrap items-center gap-2">
        <div
          appRadioGroup
          orientation="horizontal"
          [attr.aria-labelledby]="ids.drag"
          [value]="drag()"
          (valueChange)="drag.set($event === 'move' ? 'move' : 'pull')"
        >
          <app-radio value="pull">{{ t().gallery.glassDemo.settings.pull }}</app-radio>
          <app-radio value="move">{{ t().gallery.glassDemo.settings.move }}</app-radio>
        </div>
        <button appButton variant="outline" size="sm" (click)="putBack.emit()">
          {{ t().gallery.glassDemo.settings.home }}
        </button>
      </div>
    </div>
    <div class="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
      <div class="grid max-w-prose gap-1">
        <h3 class="text-sm font-semibold" [id]="ids.tempo">{{ t().gallery.glassDemo.settings.tempo }}</h3>
        <p class="text-xs text-muted-foreground" [id]="ids.tempoHint">
          {{ t().gallery.glassDemo.settings.tempoHint }}
        </p>
      </div>
      <div
        appRadioGroup
        orientation="horizontal"
        [attr.aria-labelledby]="ids.tempo"
        [attr.aria-describedby]="ids.tempoHint"
        [value]="tempo()"
        (valueChange)="tempo.set($event === 'quick' ? 'quick' : 'default')"
      >
        <app-radio value="default">{{ t().gallery.glassDemo.settings.tempos.default }}</app-radio>
        <app-radio value="quick">{{ t().gallery.glassDemo.settings.tempos.quick }}</app-radio>
      </div>
    </div>
  `,
})
class SettingsPanel {
  readonly look = model.required<Look>();
  readonly drag = model.required<Drag>();
  readonly tempo = model.required<SwapTempo>();
  /** "Put the buttons back" was pressed. */
  readonly putBack = output();

  protected readonly t = t;
  protected readonly presets = PRESETS;
  protected readonly sliders = LENS_SLIDERS.map(([key, min, max, by]) => ({
    key,
    min,
    max,
    step: by,
    format: (value: number) => shown(key, value),
  }));
  protected readonly ids = {
    lens: uniqueId("glass-lens"),
    drag: uniqueId("glass-drag"),
    tempo: uniqueId("glass-tempo"),
    tempoHint: uniqueId("glass-tempo-hint"),
  };

  protected choose(value: string | undefined): void {
    const chosen = PRESETS.find((key) => key === value);
    if (chosen !== undefined) this.look.set({ preset: chosen, lens: LENS_PRESETS[chosen] });
  }

  protected set(key: keyof LensSettings, value: number): void {
    this.look.update((look) => ({ preset: null, lens: { ...look.lens, [key]: value } }));
  }
}

@Component({
  selector: "app-gallery-glass-sections",
  imports: [
    ButtonDemo,
    Caption,
    CardDemo,
    DialogDemo,
    DropdownDemo,
    GlassAccordion,
    GlassAccordionItem,
    GlassAccordionTile,
    GlassAccordionTiles,
    GlassActionButton,
    GlassBackdrop,
    GlassBadge,
    GlassButtonGroup,
    GlassButtonGroupBody,
    GlassButtonGroupItem,
    GlassCheckbox,
    GlassConfig,
    GlassSlideToConfirm,
    GlassSlider,
    GlassStage,
    GlassSwitch,
    Icon,
    InputDemo,
    MenuDemo,
    PopoverDemo,
    SearchDemo,
    Section,
    SelectDemo,
    SettingsPanel,
    SweepDemo,
    TabsDemo,
    ToastDemo,
  ],
  host: { class: "contents" },
  template: `
    <ng-container appGlassConfig [lens]="look().lens" [pull]="drag() === 'pull'" [tempo]="tempo()">
      <app-gallery-section [heading]="t().gallery.glassDemo.settings.title">
        <app-gallery-glass-settings
          [(look)]="look"
          [(drag)]="drag"
          [(tempo)]="tempo"
          (putBack)="home.set(home() + 1)"
        />
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.button">
        <p appGalleryCaption>{{ t().gallery.glassDemo.stage }}</p>
        <app-gallery-glass-button-demo [move]="drag() === 'move'" [home]="home()" />
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.action">
        <!-- @bodyshell-example glass-stage glass-action-button -->
        <app-glass-stage class="flex h-[270px] items-center justify-center rounded-lg border">
          <div appGlassBackdrop>
            <div class="absolute top-[10%] right-[8%] size-24 rounded-full bg-chart-2"></div>
            <div
              class="absolute right-0 bottom-[13%] left-0 h-6 bg-[repeating-linear-gradient(90deg,var(--foreground)_0_12px,transparent_12px_26px)]"
            ></div>
          </div>
          <app-glass-action-button [labels]="t().gallery.glassDemo.action" [action]="simulate" />
        </app-glass-stage>
        <!-- @bodyshell-example-end -->
        <p appGalleryCaption>{{ t().gallery.glassDemo.action.caption }}</p>
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.group">
        <!-- @bodyshell-example glass-button-group -->
        <app-glass-stage class="flex h-[270px] items-center justify-center rounded-lg border">
          <div appGlassBackdrop>
            <div class="absolute inset-0 grid grid-cols-6">
              <div class="bg-chart-2"></div>
              <div class="bg-background"></div>
              <div class="bg-chart-1"></div>
              <div class="bg-foreground"></div>
              <div class="bg-chart-4"></div>
              <div class="bg-muted"></div>
            </div>
          </div>
          <app-glass-button-group [label]="t().gallery.glassDemo.group.label">
            <div appGlassButtonGroupBody material="inverse">
              <button appGlassButtonGroupItem reveal [label]="t().gallery.glassDemo.group.back">
                <svg [appIcon]="icons.back"></svg>
              </button>
            </div>
            <div appGlassButtonGroupBody material="surface">
              <button appGlassButtonGroupItem reveal keep [label]="t().gallery.glassDemo.group.archive">
                <svg [appIcon]="icons.archive"></svg>
              </button>
              <button appGlassButtonGroupItem reveal keep [label]="t().gallery.glassDemo.group.report">
                <svg [appIcon]="icons.report"></svg>
              </button>
            </div>
            <div appGlassButtonGroupBody material="clear">
              <button appGlassButtonGroupItem reveal [label]="t().gallery.glassDemo.group.snooze">
                <svg [appIcon]="icons.snooze"></svg>
              </button>
            </div>
            <div appGlassButtonGroupBody material="surface">
              <button appGlassButtonGroupItem [label]="t().gallery.glassDemo.group.more">
                <svg [appIcon]="icons.more"></svg>
              </button>
            </div>
          </app-glass-button-group>
        </app-glass-stage>
        <!-- @bodyshell-example-end -->
        <p appGalleryCaption>{{ t().gallery.glassDemo.group.caption }}</p>
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.slide">
        <!-- @bodyshell-example glass-slide-to-confirm -->
        <app-glass-stage class="flex h-[270px] items-center justify-center rounded-lg border">
          <div appGlassBackdrop>
            <div class="absolute top-[9%] right-[9%] size-14 rounded-full bg-chart-1"></div>
          </div>
          <app-glass-slide-to-confirm
            [label]="t().gallery.glassDemo.slide.label"
            [labels]="t().gallery.glassDemo.slide"
            [action]="simulate"
          />
        </app-glass-stage>
        <!-- @bodyshell-example-end -->
        <p appGalleryCaption>{{ t().gallery.glassDemo.slide.caption }}</p>
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.tabs">
        <app-gallery-glass-tabs-demo />
        <p appGalleryCaption>{{ t().gallery.glassDemo.tabs.caption }}</p>
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.switch">
        <!-- @bodyshell-example glass-switch -->
        <app-glass-stage
          class="flex h-[270px] flex-col items-center justify-center gap-4.5 rounded-lg border"
        >
          <div appGlassBackdrop>
            <div class="absolute bottom-6 left-[12%] size-16 rounded-full bg-chart-3"></div>
          </div>
          <app-glass-switch
            class="w-55"
            [checked]="true"
            [label]="t().gallery.glassDemo.switches.notifications"
            [description]="t().gallery.glassDemo.switches.banners"
          />
          <app-glass-switch class="w-55" color="var(--chart-3)" [label]="t().gallery.glassDemo.switches.wifi" />
          <app-glass-switch
            class="w-55"
            color="var(--chart-4)"
            [checked]="true"
            [label]="t().gallery.glassDemo.switches.lowPower"
          />
        </app-glass-stage>
        <!-- @bodyshell-example-end -->
        <p appGalleryCaption>{{ t().gallery.glassDemo.switches.caption }}</p>
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.checkbox">
        <!-- @bodyshell-example glass-checkbox -->
        <app-glass-stage
          class="flex h-[270px] flex-col items-center justify-center gap-4.5 rounded-lg border"
        >
          <div appGlassBackdrop>
            <div class="absolute top-6 right-[14%] h-12 w-24 rounded-full bg-chart-5"></div>
          </div>
          <app-glass-checkbox
            class="w-55"
            [checked]="true"
            [label]="t().gallery.glassDemo.checkboxes.remember"
          />
          <app-glass-checkbox
            class="w-55"
            shape="circle"
            [label]="t().gallery.glassDemo.checkboxes.circle"
          />
          <app-glass-checkbox
            class="w-55"
            color="var(--chart-5)"
            [checked]="true"
            [label]="t().gallery.glassDemo.checkboxes.copy"
          />
        </app-glass-stage>
        <!-- @bodyshell-example-end -->
        <p appGalleryCaption>{{ t().gallery.glassDemo.checkboxes.caption }}</p>
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.slider">
        <!-- @bodyshell-example glass-slider -->
        <app-glass-stage
          class="flex h-[270px] flex-col items-center justify-center gap-4.5 rounded-lg border"
        >
          <div appGlassBackdrop>
            <div class="absolute top-8 left-[10%] size-14 rotate-12 rounded-xl bg-chart-4"></div>
          </div>
          <app-glass-slider [label]="t().gallery.glassDemo.sliders.brightness" [(value)]="brightness">
            <svg start [appIcon]="icons.moon"></svg>
            <svg end [appIcon]="icons.sun"></svg>
          </app-glass-slider>
          <app-glass-slider
            color="var(--chart-2)"
            [label]="t().gallery.glassDemo.sliders.volume"
            [value]="60"
          />
        </app-glass-stage>
        <!-- @bodyshell-example-end -->
        <p appGalleryCaption>{{ t().gallery.glassDemo.sliders.caption }}</p>
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.card">
        <app-gallery-glass-card-demo />
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.badge">
        <!-- @bodyshell-example glass-badge -->
        <app-glass-stage class="h-[270px] rounded-lg border">
          <div appGlassBackdrop></div>
          <div
            class="absolute top-6 left-1/2 w-[min(280px,86%)] -translate-x-1/2 rounded-3xl border bg-card px-5 py-4 text-card-foreground"
          >
            <p class="text-[22px] font-bold tracking-tight">{{ t().gallery.glassDemo.badge.month }}</p>
            <p class="mt-1.5 text-sm leading-snug text-muted-foreground">
              {{ t().gallery.glassDemo.badge.news }}
            </p>
            <app-glass-badge
              color="var(--destructive)"
              ink="var(--background)"
              class="absolute -top-2.5 -right-2.5"
              [text]="t().gallery.glassDemo.badge.fresh"
            />
          </div>
          <div class="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-7.5">
            <div class="relative size-16 rounded-[20px] bg-chart-4">
              <app-glass-badge
                color="var(--foreground)"
                ink="var(--background)"
                dot="var(--chart-4)"
                class="absolute -top-2 -right-3"
                [text]="t().gallery.glassDemo.badge.beta"
              />
            </div>
            <div class="relative size-16 rounded-[20px] bg-chart-5">
              <app-glass-badge
                color="var(--background)"
                ink="var(--foreground)"
                dot="var(--chart-5)"
                class="absolute -top-2 -right-3"
                [text]="t().gallery.glassDemo.badge.live"
              />
            </div>
            <div class="relative size-16 rounded-[20px] bg-chart-1">
              <app-glass-badge class="absolute -top-2 -right-3" [text]="t().gallery.glassDemo.badge.pro" />
            </div>
          </div>
        </app-glass-stage>
        <!-- @bodyshell-example-end -->
        <p appGalleryCaption>{{ t().gallery.glassDemo.badge.caption }}</p>
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.input">
        <app-gallery-glass-input-demo />
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.dialog">
        <app-gallery-glass-dialog-demo />
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.select">
        <app-gallery-glass-select-demo />
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.dropdown">
        <app-gallery-glass-dropdown-demo />
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.popover">
        <app-gallery-glass-popover-demo />
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.menu">
        <app-gallery-glass-menu-demo />
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.search">
        <app-gallery-glass-search-demo />
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.accordion">
        <!-- @bodyshell-example glass-accordion -->
        <app-glass-stage class="flex h-[370px] items-center justify-center rounded-lg border">
          <div appGlassBackdrop>
            <div class="absolute top-8 right-[20%] size-24 rounded-full bg-chart-7"></div>
            <div class="absolute bottom-6 left-[30%] h-16 w-44 rounded-full bg-chart-2"></div>
          </div>
          <app-glass-accordion
            [label]="t().gallery.glassDemo.accordion.label"
            [labels]="t().gallery.glassDemo.accordion"
          >
            @for (step of t().gallery.glassDemo.accordion.steps; track $index) {
              <li appGlassAccordionItem [value]="'' + $index" [label]="step.title">
                <svg icon [appIcon]="icons.step" stroke-width="1.5"></svg>
                <p>
                  <b>{{ step.title }}.</b> {{ step.text }}
                </p>
              </li>
            }
          </app-glass-accordion>
        </app-glass-stage>
        <!-- @bodyshell-example-end -->
        <p appGalleryCaption>{{ t().gallery.glassDemo.accordion.caption }}</p>
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.tiles">
        <!-- @bodyshell-example glass-accordion-tiles -->
        <app-glass-stage class="flex h-[330px] items-center justify-center rounded-lg border">
          <div appGlassBackdrop>
            <div class="absolute top-6 left-[8%] size-24 rounded-full bg-chart-4"></div>
            <div class="absolute right-[6%] bottom-10 h-20 w-36 rotate-12 rounded-2xl bg-chart-5"></div>
          </div>
          <app-glass-accordion-tiles value="0">
            @for (item of t().gallery.glassDemo.tiles.items; track $index) {
              <div appGlassAccordionTile [value]="'' + $index" [title]="item.title">
                <p>{{ item.text }}</p>
              </div>
            }
          </app-glass-accordion-tiles>
        </app-glass-stage>
        <!-- @bodyshell-example-end -->
        <p appGalleryCaption>{{ t().gallery.glassDemo.tiles.caption }}</p>
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.toast">
        <app-gallery-glass-toast-demo />
      </app-gallery-section>

      <app-gallery-section [heading]="t().gallery.glassDemo.sections.sweep">
        <app-gallery-glass-sweep-demo />
      </app-gallery-section>
    </ng-container>
  `,
})
export class GlassSections {
  protected readonly t = t;
  protected readonly simulate = simulate;
  protected readonly icons = {
    back: ArrowLeft,
    archive: Archive,
    report: Flag,
    snooze: Clock,
    more: Ellipsis,
    moon: Moon,
    sun: Sun,
    step: CirclePlus,
  };
  protected readonly look = signal<Look>({ preset: "clear", lens: LENS_PRESETS.clear });
  protected readonly drag = signal<Drag>("pull");
  protected readonly home = signal(0);
  protected readonly tempo = signal<SwapTempo>("default");
  protected readonly brightness = signal(40);
}
