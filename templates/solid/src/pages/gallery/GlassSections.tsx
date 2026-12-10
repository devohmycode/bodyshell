// The gallery's glass sections: each glass component on its own stage, over a backdrop drawn from the
// theme's tokens (a faint grid and shapes in the chart colours), so the glass has something to bend. They
// open on the settings that every stage of the tab follows.
import AlarmClockIcon from "lucide-solid/icons/alarm-clock";
import ArchiveIcon from "lucide-solid/icons/archive";
import ArrowLeftIcon from "lucide-solid/icons/arrow-left";
import BellIcon from "lucide-solid/icons/bell";
import BookmarkIcon from "lucide-solid/icons/bookmark";
import CheckIcon from "lucide-solid/icons/check";
import ChevronDownIcon from "lucide-solid/icons/chevron-down";
import CirclePlusIcon from "lucide-solid/icons/circle-plus";
import ClockIcon from "lucide-solid/icons/clock";
import CloudIcon from "lucide-solid/icons/cloud";
import CopyIcon from "lucide-solid/icons/copy";
import DownloadIcon from "lucide-solid/icons/download";
import EllipsisIcon from "lucide-solid/icons/ellipsis";
import FlagIcon from "lucide-solid/icons/flag";
import FolderIcon from "lucide-solid/icons/folder";
import LayoutGridIcon from "lucide-solid/icons/layout-grid";
import MailIcon from "lucide-solid/icons/mail";
import MoonIcon from "lucide-solid/icons/moon";
import PencilIcon from "lucide-solid/icons/pencil";
import PlusIcon from "lucide-solid/icons/plus";
import ShareIcon from "lucide-solid/icons/share";
import SunIcon from "lucide-solid/icons/sun";
import SunriseIcon from "lucide-solid/icons/sunrise";
import TrashIcon from "lucide-solid/icons/trash";
import UsersIcon from "lucide-solid/icons/users";
import ZapIcon from "lucide-solid/icons/zap";
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  Index,
  type JSX,
  onCleanup,
  onMount,
  Show,
} from "solid-js";
import { Dynamic } from "solid-js/web";

import { Button } from "../../components/ui/button.tsx";
import { GlassAccordion } from "../../components/ui/glass-accordion.tsx";
import { GlassAccordionTiles } from "../../components/ui/glass-accordion-tiles.tsx";
import { GlassActionButton } from "../../components/ui/glass-action-button.tsx";
import { GlassBadge } from "../../components/ui/glass-badge.tsx";
import { GlassButton } from "../../components/ui/glass-button.tsx";
import {
  GlassButtonGroup,
  GlassButtonGroupBody,
  GlassButtonGroupItem,
} from "../../components/ui/glass-button-group.tsx";
import { GlassCard } from "../../components/ui/glass-card.tsx";
import { GlassCheckbox } from "../../components/ui/glass-checkbox.tsx";
import { GlassDialog } from "../../components/ui/glass-dialog.tsx";
import { GlassDropdownMenu } from "../../components/ui/glass-dropdown-menu.tsx";
import { GlassInput } from "../../components/ui/glass-input.tsx";
import { GlassMenu } from "../../components/ui/glass-menu.tsx";
import { GlassPopover } from "../../components/ui/glass-popover.tsx";
import { GlassSearch, type GlassSearchLayer } from "../../components/ui/glass-search.tsx";
import { GlassSelect } from "../../components/ui/glass-select.tsx";
import { GlassSlideToConfirm } from "../../components/ui/glass-slide-to-confirm.tsx";
import { GlassSlider } from "../../components/ui/glass-slider.tsx";
import { GlassConfig, GlassStage, useGlassStage } from "../../components/ui/glass-stage.tsx";
import { GlassSwap } from "../../components/ui/glass-swap.tsx";
import {
  GlassSweep,
  type GlassSweepColors,
  type GlassSweepHandle,
} from "../../components/ui/glass-sweep.tsx";
import { GlassSwitch } from "../../components/ui/glass-switch.tsx";
import { GlassTabs } from "../../components/ui/glass-tabs.tsx";
import { GlassToaster, type GlassToasterHandle } from "../../components/ui/glass-toast.tsx";
import {
  type LensPreset,
  type LensSettings,
  LENS_PRESETS,
} from "../../components/ui/lib/glass/lens.ts";
import { clamp, SPR, spring, step, type SwapTempo } from "../../components/ui/lib/glass/motion.ts";
import type { Part, Stage } from "../../components/ui/lib/glass/stage.ts";
import { RadioGroup } from "../../components/ui/radio-group.tsx";
import { Slider } from "../../components/ui/slider.tsx";
import { language, t } from "../../i18n/index.ts";
import { Caption, Section } from "./parts.tsx";

/** The texts of the glass tab. */
const texts = () => t().gallery.glassDemo;

/** A simulated action: it takes a moment, then succeeds. */
const simulate = () => new Promise<void>((resolve) => setTimeout(resolve, 1400));

/** What the glass lies over: a faint grid on the muted colour, and the shapes given. */
function Backdrop(props: { readonly children?: JSX.Element }) {
  return (
    <div
      aria-hidden="true"
      class="absolute inset-0 bg-muted bg-[linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] bg-size-[32px_32px] bg-center"
    >
      {props.children}
    </div>
  );
}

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
    this.goal = [
      clamp(x, 12 - left, this.stage.width - 12 - left - rect.w),
      clamp(y, 48 - middle, this.stage.height - 48 - middle),
    ];
    this.stage.mark();
  }

  step(dt: number): boolean {
    const across = step(this.x, this.goal[0], ...SPR.move, dt, 0.02);
    const down = step(this.y, this.goal[1], ...SPR.move, dt, 0.02);
    if (this.element)
      this.element.style.translate = `${this.x.v.toFixed(2)}px ${this.y.v.toFixed(2)}px`;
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
function PairMover(props: {
  readonly move: boolean;
  readonly home: number;
  readonly children: JSX.Element;
}) {
  const stage = useGlassStage();
  const part = new PairPart(stage);
  let element!: HTMLDivElement;

  onMount(() => {
    const root = element;
    part.element = root;
    const remove = stage.add(part, true);
    let grab: {
      id: number;
      x: number;
      y: number;
      from: readonly [number, number];
      dragged: boolean;
    } | null = null;
    let swallow = false;
    const down = (event: PointerEvent) => {
      if (
        event.button !== 0 ||
        !(event.target instanceof Element) ||
        event.target.closest("button") === null
      )
        return;
      grab = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        from: [...part.goal],
        dragged: false,
      };
      swallow = false;
    };
    const drag = (event: PointerEvent) => {
      if (grab === null || event.pointerId !== grab.id || !props.move) return;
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
    root.addEventListener("pointerdown", down);
    root.addEventListener("pointermove", drag);
    root.addEventListener("pointerup", up);
    root.addEventListener("pointercancel", up);
    root.addEventListener("click", click, true);
    root.addEventListener("keydown", keys);
    onCleanup(() => {
      remove();
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("pointermove", drag);
      root.removeEventListener("pointerup", up);
      root.removeEventListener("pointercancel", up);
      root.removeEventListener("click", click, true);
      root.removeEventListener("keydown", keys);
      root.style.translate = "";
      part.element = null;
    });
  });

  createEffect(() => {
    if (props.home > 0) part.aim(0, 0);
  });

  return (
    <div ref={element} data-glass-skip="" class="relative z-2 flex items-center gap-2.5">
      {props.children}
    </div>
  );
}

/** The two glass buttons: the wide one's label and the round one's icon change when pressed, then come back. */
function ButtonDemo(props: { readonly move: boolean; readonly home: number }) {
  const [count, setCount] = createSignal(0);
  const [done, setDone] = createSignal<readonly [boolean, boolean]>([false, false]);
  const timers: number[] = [];
  onCleanup(() => timers.forEach((timer) => clearTimeout(timer)));
  const answer = (which: 0 | 1) => {
    setCount((value) => value + 1);
    setDone((value) => (which === 0 ? [true, value[1]] : [value[0], true]));
    clearTimeout(timers[which]);
    timers[which] = window.setTimeout(
      () => setDone((value) => (which === 0 ? [false, value[1]] : [value[0], false])),
      1600,
    );
  };
  return (
    <>
      <GlassStage class="flex h-80 items-center justify-center rounded-lg border">
        <Backdrop>
          <div class="absolute top-[12%] left-[8%] size-28 rounded-full bg-chart-1" />
          <div class="absolute top-[52%] left-[30%] h-24 w-40 -rotate-12 rounded-2xl bg-chart-2" />
          <div class="absolute top-[14%] right-[10%] size-32 rounded-3xl bg-chart-3" />
          <div class="absolute right-[22%] bottom-[10%] size-20 rounded-full bg-chart-4" />
          <div class="absolute bottom-[8%] left-[6%] h-10 w-24 rounded-md bg-foreground" />
        </Backdrop>
        <PairMover move={props.move} home={props.home}>
          {/* @bodyshell-example glass-button glass-swap */}
          <GlassButton class="h-16 w-50" onClick={() => answer(0)}>
            <GlassSwap>{done()[0] ? texts().button.done : texts().button.rest}</GlassSwap>
          </GlassButton>
          <GlassButton
            class="size-16 px-0"
            aria-label={done()[1] ? texts().button.added : texts().button.add}
            onClick={() => answer(1)}
          >
            <GlassSwap swapKey={done()[1] ? "check" : "plus"}>
              {done()[1] ? <CheckIcon aria-hidden="true" /> : <PlusIcon aria-hidden="true" />}
            </GlassSwap>
          </GlassButton>
          {/* @bodyshell-example-end */}
        </PairMover>
      </GlassStage>
      <Caption>
        {texts().button.caption} {texts().button.count(count())}
      </Caption>
    </>
  );
}

const RANGES = ["day", "week", "month", "year"] as const;
type Range = (typeof RANGES)[number];

/** The figure over the tabs changes letter by letter with the range chosen. */
function TabsDemo() {
  const [range, setRange] = createSignal<Range>("week");
  return (
    <GlassStage class="flex h-[270px] items-center justify-center rounded-lg border">
      <Backdrop>
        <div class="absolute top-6 left-[10%] h-16 w-28 rounded-full bg-chart-5" />
        <div class="absolute right-[12%] bottom-8 size-20 rotate-12 rounded-2xl bg-chart-1" />
      </Backdrop>
      <div class="relative flex flex-col items-center gap-4">
        <div
          data-glass-skip=""
          class="relative z-2 grid justify-items-center gap-1 text-foreground"
        >
          <p class="flex items-baseline gap-1.5">
            <GlassSwap class="text-5xl leading-none font-semibold tabular-nums">
              {texts().tabs.figures[range()]}
            </GlassSwap>
            <span class="text-xl font-medium text-muted-foreground">{texts().tabs.unit}</span>
          </p>
          <p class="text-sm text-muted-foreground">{texts().tabs.distance[range()]}</p>
        </div>
        {/* @bodyshell-example glass-tabs */}
        <GlassTabs
          label={texts().tabs.label}
          options={RANGES.map((value) => ({ value, label: texts().tabs[value] }))}
          value={range()}
          onValueChange={(value) => {
            const next = RANGES.find((entry) => entry === value);
            if (next) setRange(next);
          }}
        />
        {/* @bodyshell-example-end */}
      </div>
    </GlassStage>
  );
}

const CAPSULES = [
  "bg-chart-1",
  "bg-chart-2",
  "bg-chart-3",
  "bg-chart-5",
  "bg-chart-4",
  "bg-chart-7",
];

/** The two cards: the weather and today's agenda (the second shows on a wide stage only). */
function CardDemo() {
  const now = new Date();
  const agenda = () =>
    [
      [texts().card.review, texts().card.reviewWhen, "bg-chart-1"],
      [texts().card.launch, texts().card.launchWhen, "bg-chart-2"],
    ] as const;
  return (
    <>
      {/* @bodyshell-example glass-card */}
      <GlassStage class="flex h-75 items-center justify-center gap-5 rounded-lg border">
        <Backdrop>
          <For each={[0, 1]}>
            {(row) => (
              <div
                class={`absolute left-0 flex gap-3 ${row === 0 ? "bottom-[calc(50%+6px)]" : "top-[calc(50%+6px)]"}`}
              >
                <For each={Array.from({ length: 16 }, (_, index) => index)}>
                  {(index) => (
                    <div
                      class={`h-24 w-12 shrink-0 rounded-full ${CAPSULES[(index + row * 3) % CAPSULES.length]}`}
                    />
                  )}
                </For>
              </div>
            )}
          </For>
          <div class="absolute inset-y-0 left-0 w-[10%] bg-linear-to-r from-muted to-transparent" />
          <div class="absolute inset-y-0 right-0 w-[10%] bg-linear-to-l from-muted to-transparent" />
        </Backdrop>
        <GlassCard role="group" aria-label={texts().card.weather} class="size-44 p-4">
          <p class="text-[13px] font-semibold">{texts().card.city}</p>
          <p class="mt-1 text-[44px] leading-none font-light tracking-tighter">
            {texts().card.temperature}
          </p>
          <p class="mt-auto flex flex-col gap-1 text-xs font-semibold">
            <CloudIcon aria-hidden="true" class="size-4" />
            {texts().card.sky}
          </p>
          <p class="text-xs font-semibold text-muted-foreground">{texts().card.range}</p>
        </GlassCard>
        <GlassCard
          role="group"
          aria-label={texts().card.today}
          class="h-44 w-64 gap-1.5 p-5 max-[560px]:hidden"
        >
          <p class="text-sm font-semibold text-destructive">
            {now.toLocaleDateString(language(), { weekday: "long" })}
          </p>
          <p class="text-[34px] leading-none font-semibold tracking-tighter">{now.getDate()}</p>
          <Index each={agenda()}>
            {(entry) => (
              <div class="mt-1 flex gap-2">
                <i class={`w-1 shrink-0 rounded-sm ${entry()[2]}`} />
                <span>
                  <b class="block text-[13px] leading-snug font-semibold">{entry()[0]}</b>
                  <small class="block text-[11px] leading-snug font-medium text-muted-foreground">
                    {entry()[1]}
                  </small>
                </span>
              </div>
            )}
          </Index>
        </GlassCard>
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts().card.caption}</Caption>
    </>
  );
}

/** A field and its button: subscribe with a wrong address and the field shakes. */
function InputDemo() {
  const [done, setDone] = createSignal(false);
  return (
    <>
      {/* @bodyshell-example glass-input */}
      <GlassStage class="flex h-[270px] items-center justify-center rounded-lg border">
        <Backdrop>
          <div class="absolute top-6 left-[12%] size-16 rounded-full bg-chart-1" />
          <div class="absolute right-[10%] bottom-8 h-12 w-28 rounded-full bg-chart-4" />
        </Backdrop>
        <form
          novalidate
          class="flex w-[min(330px,100%-32px)] items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const field = event.currentTarget.elements.namedItem("email");
            if (field instanceof HTMLInputElement && field.checkValidity()) setDone(true);
          }}
        >
          <GlassInput
            class="flex-1"
            name="email"
            type="email"
            required
            autocomplete="email"
            label={texts().input.label}
            placeholder={texts().input.placeholder}
            clearLabel={texts().input.clear}
            icon={<MailIcon aria-hidden="true" />}
            invalidMessage={(validity) =>
              validity.valueMissing ? texts().input.missing : texts().input.invalid
            }
            onInput={() => setDone(false)}
          />
          <GlassButton type="submit" cover={0.6} class="h-10 min-w-0 px-4 text-sm">
            <GlassSwap>{done() ? texts().input.subscribed : texts().input.subscribe}</GlassSwap>
          </GlassButton>
        </form>
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts().input.caption}</Caption>
    </>
  );
}

/** A board's name, renamed in a dialog. */
function DialogDemo() {
  const [open, setOpen] = createSignal(false);
  const [name, setName] = createSignal<string | null>(null);
  // The field's text: the board's name again each time the dialog opens.
  const [draft, setDraft] = createSignal("");
  const shown = () => name() ?? texts().dialog.name;
  const choice =
    "h-12 flex-[1_1_calc(50%-5px)] cursor-pointer rounded-full border-0 px-5 text-[15px] leading-none font-semibold transition-[background-color,scale,filter] duration-150 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-97 motion-reduce:active:scale-100";
  return (
    <>
      {/* @bodyshell-example glass-dialog */}
      <GlassStage class="flex h-[270px] items-center justify-center rounded-lg border">
        <Backdrop>
          <div class="absolute top-8 left-[14%] h-20 w-32 -rotate-6 rounded-2xl bg-chart-2" />
          <div class="absolute right-[12%] bottom-6 size-20 rounded-full bg-chart-3" />
        </Backdrop>
        <GlassDialog
          open={open()}
          onOpenChange={(next) => {
            if (next) setDraft(shown());
            setOpen(next);
          }}
          trigger={
            <>
              <PencilIcon aria-hidden="true" />
              <GlassSwap>{shown()}</GlassSwap>
            </>
          }
          title={texts().dialog.title}
          description={texts().dialog.description}
        >
          <form
            class="contents"
            onSubmit={(event) => {
              event.preventDefault();
              const value = draft().trim();
              if (!value) return;
              setName(value);
              setOpen(false);
            }}
          >
            <input
              name="name"
              aria-label={texts().dialog.field}
              required
              value={draft()}
              onInput={(event) => setDraft(event.currentTarget.value)}
              class="-mx-2 h-12 rounded-full border-0 bg-foreground/8 px-5 text-inherit outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
            <div class="-mx-2 mt-2.5 flex flex-wrap-reverse gap-2.5">
              <button
                type="button"
                data-glass-close=""
                onClick={() => setOpen(false)}
                class={`${choice} bg-foreground/10 text-foreground hover:bg-foreground/15`}
              >
                {texts().dialog.cancel}
              </button>
              <button
                type="submit"
                data-glass-close=""
                class={`${choice} bg-primary text-primary-foreground hover:brightness-95`}
              >
                {texts().dialog.save}
              </button>
            </div>
          </form>
        </GlassDialog>
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts().dialog.caption}</Caption>
    </>
  );
}

/** A delivery speed, one of them closed today. */
function SelectDemo() {
  return (
    <>
      {/* @bodyshell-example glass-select */}
      <GlassStage class="flex h-[330px] items-start justify-center rounded-lg border pt-11">
        <Backdrop>
          <div class="absolute bottom-8 left-[10%] size-24 rounded-full bg-chart-5" />
          <div class="absolute top-[40%] right-[8%] h-16 w-36 rotate-12 rounded-2xl bg-chart-1" />
        </Backdrop>
        <GlassSelect
          label={texts().select.label}
          placeholder={texts().select.placeholder}
          options={[
            { value: "standard", label: texts().select.standard },
            { value: "express", label: texts().select.express },
            { value: "same-day", label: texts().select.sameDay },
            { value: "pickup", label: texts().select.pickup, disabled: true },
          ]}
        />
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts().select.caption}</Caption>
    </>
  );
}

/** A menu of actions on a board. */
function DropdownDemo() {
  return (
    <>
      {/* @bodyshell-example glass-dropdown-menu */}
      <GlassStage class="flex h-[330px] items-center justify-center rounded-lg border">
        <Backdrop>
          <div class="absolute top-6 right-[14%] size-20 rounded-full bg-chart-2" />
          <div class="absolute bottom-6 left-[12%] h-14 w-32 rounded-full bg-chart-7" />
        </Backdrop>
        <GlassDropdownMenu
          label={texts().dropdown.options}
          trigger={
            <>
              <GlassSwap>{texts().dropdown.options}</GlassSwap>
              <ChevronDownIcon aria-hidden="true" class="text-muted-foreground" />
            </>
          }
          items={[
            { label: texts().dropdown.rename, icon: PencilIcon },
            { label: texts().dropdown.duplicate, icon: CopyIcon },
            { label: texts().dropdown.share, icon: ShareIcon },
            "separator",
            { label: texts().dropdown.delete, icon: TrashIcon, danger: true },
          ]}
        />
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts().dropdown.caption}</Caption>
    </>
  );
}

const WHEN = ["hour", "tonight", "tomorrow"] as const;
type When = (typeof WHEN)[number];
const WHEN_ICONS = {
  hour: ClockIcon,
  tonight: MoonIcon,
  tomorrow: SunriseIcon,
} as const satisfies Record<When, unknown>;

/** A reminder: the time picked becomes the button's label. */
function PopoverDemo() {
  const [when, setWhen] = createSignal<When | null>(null);
  const label = () => {
    const picked = when();
    return picked ? texts().popover[picked] : texts().popover.remind;
  };
  return (
    <>
      {/* @bodyshell-example glass-popover */}
      <GlassStage class="flex h-[330px] items-center justify-center rounded-lg border">
        <Backdrop>
          <div class="absolute top-8 left-[10%] size-24 rotate-12 rounded-3xl bg-chart-4" />
          <div class="absolute right-[10%] bottom-10 size-16 rounded-full bg-chart-1" />
        </Backdrop>
        <GlassPopover
          trigger={
            <>
              <AlarmClockIcon aria-hidden="true" />
              <GlassSwap>{label()}</GlassSwap>
            </>
          }
          title={texts().popover.remind}
          description={texts().popover.description}
        >
          <div class="flex flex-col items-start gap-1.5">
            <For each={WHEN}>
              {(key) => (
                <button
                  type="button"
                  data-glass-close=""
                  onClick={() => setWhen(key)}
                  class="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border-0 bg-foreground/10 px-4 text-sm leading-none font-semibold text-foreground transition-[background-color,scale] duration-150 outline-none hover:bg-foreground/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-97 motion-reduce:active:scale-100 [&_svg]:size-4"
                >
                  <Dynamic component={WHEN_ICONS[key]} aria-hidden="true" />
                  {texts().popover[key]}
                </button>
              )}
            </For>
          </div>
        </GlassPopover>
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts().popover.caption}</Caption>
    </>
  );
}

/** A menu of what to do with a track, with a submenu of where to move it. */
function MenuDemo() {
  return (
    <>
      {/* @bodyshell-example glass-menu */}
      <GlassStage class="flex h-[370px] items-start justify-center rounded-lg border pt-11">
        <Backdrop>
          <div class="absolute top-[30%] left-[8%] h-24 w-40 -rotate-6 rounded-2xl bg-chart-3" />
          <div class="absolute right-[8%] bottom-8 size-24 rounded-full bg-chart-5" />
        </Backdrop>
        <GlassMenu
          label={texts().menu.more}
          icon={<EllipsisIcon aria-hidden="true" />}
          items={[
            { label: texts().menu.save, icon: BookmarkIcon },
            { label: texts().menu.share, icon: ShareIcon },
            { label: texts().menu.download, icon: DownloadIcon },
            {
              label: texts().menu.move,
              icon: FolderIcon,
              items: [
                { label: texts().menu.favourites },
                { label: texts().menu.archive },
                { label: texts().menu.newFolder },
              ],
            },
            "separator",
            { label: texts().menu.delete, icon: TrashIcon, danger: true },
          ]}
        />
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts().menu.caption}</Caption>
    </>
  );
}

/** A search over four layers: apps, files, people and actions. */
function SearchDemo() {
  const [opened, setOpened] = createSignal<string | null>(null);
  const layers = createMemo<GlassSearchLayer[]>(() => {
    const search = texts().search;
    return [
      {
        value: "apps",
        label: search.apps,
        icon: LayoutGridIcon,
        items: search.appItems.map((label) => ({ label })),
      },
      { value: "files", label: search.files, icon: FolderIcon, items: search.fileItems },
      { value: "people", label: search.people, icon: UsersIcon, items: search.peopleItems },
      {
        value: "actions",
        label: search.actions,
        icon: ZapIcon,
        items: search.actionItems.map((label) => ({ label })),
      },
    ];
  });
  const placeholder = () => {
    const name = opened();
    return name ? texts().search.opened(name) : texts().search.placeholder;
  };
  return (
    <>
      {/* @bodyshell-example glass-search */}
      <GlassStage class="flex h-[330px] items-start justify-center rounded-lg border pt-11">
        <Backdrop>
          <div class="absolute bottom-10 left-[16%] size-20 rounded-full bg-chart-1" />
          <div class="absolute right-[12%] bottom-6 h-24 w-36 rotate-6 rounded-3xl bg-chart-2" />
        </Backdrop>
        <GlassSearch
          layers={layers()}
          label={texts().search.label}
          placeholder={placeholder()}
          resultsLabel={texts().search.results}
          emptyText={texts().search.none}
          onRun={(item) => setOpened(item.label)}
        />
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts().search.caption}</Caption>
    </>
  );
}

/** The accordion's icon: a plus in a circle, drawn thin. */
function ThinCirclePlus(props: { readonly "aria-hidden"?: "true" }) {
  return <CirclePlusIcon {...props} strokeWidth={1.5} />;
}

/** Toasts that arrive on the stage when the button is pressed. */
function ToastDemo() {
  let toaster!: GlassToasterHandle;
  let next = 0;
  return (
    <>
      {/* @bodyshell-example glass-toast */}
      <GlassStage class="flex h-[430px] items-end justify-center rounded-lg border pb-7">
        <Backdrop>
          <div class="absolute top-[20%] left-[8%] size-28 rounded-full bg-chart-3" />
          <div class="absolute right-[6%] bottom-[30%] h-20 w-40 -rotate-12 rounded-2xl bg-chart-4" />
        </Backdrop>
        <GlassButton
          cover={0.6}
          class="h-12 px-[22px] text-[15px] [&_svg]:size-4"
          onClick={() => {
            const items = texts().toast.items;
            const item = items[next++ % items.length];
            if (item)
              toaster.notify({
                title: item.title,
                description: item.text,
                action: { label: item.action },
              });
          }}
        >
          <BellIcon aria-hidden="true" />
          {texts().toast.notify}
        </GlassButton>
        <GlassToaster
          ref={toaster}
          label={texts().toast.region}
          labels={{
            title: texts().toast.title,
            showLess: texts().toast.showLess,
            clear: texts().toast.clear,
          }}
        />
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts().toast.caption}</Caption>
    </>
  );
}

/** The wave's colours: the theme's success colour, deep to pale. */
const SUCCESS: GlassSweepColors = [
  "color-mix(in oklab, var(--success) 70%, black)",
  "var(--success)",
  "color-mix(in oklab, var(--success) 55%, white)",
  "color-mix(in oklab, var(--success) 25%, white)",
];

/** A payment: the stage turns to its receipt, and back to the order from the top. */
function SweepDemo() {
  let sweep!: GlassSweepHandle;
  const [phase, setPhase] = createSignal<"idle" | "paying" | "paid">("idle");
  const [settled, setSettled] = createSignal(false);
  const word = () => {
    const now = phase();
    return now === "idle"
      ? texts().sweep.pay
      : now === "paying"
        ? texts().sweep.paying
        : texts().sweep.paid;
  };
  return (
    <>
      {/* @bodyshell-example glass-sweep */}
      <GlassStage class="flex h-75 items-end justify-center rounded-lg border pb-10">
        <Backdrop />
        <div class="absolute inset-x-0 top-14 flex flex-col items-center gap-1.5 text-foreground">
          <Show
            when={phase() === "paid"}
            fallback={
              <>
                <p class="text-[52px] leading-none font-bold tracking-[-.03em]">
                  {texts().sweep.price}
                </p>
                <p class="text-[15px] text-muted-foreground">{texts().sweep.order}</p>
              </>
            }
          >
            <p class="text-[52px] leading-none font-bold tracking-[-.03em] text-success">
              {texts().sweep.paid}
            </p>
          </Show>
        </div>
        <Show when={phase() === "paid" && settled()}>
          <button
            type="button"
            data-glass-skip=""
            onClick={() => {
              setSettled(false);
              void sweep.turn({ from: "top", work: 300, change: () => setPhase("idle") });
            }}
            class="absolute top-[120px] left-1/2 z-2 -translate-x-1/2 cursor-pointer border-0 bg-transparent px-2 py-1 text-[15px] text-primary underline outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {texts().sweep.back}
          </button>
        </Show>
        <GlassSweep
          ref={sweep}
          colors={SUCCESS}
          aria-disabled={phase() === "paid"}
          onAction={() => {
            setPhase("paying");
            return simulate();
          }}
          onTurn={() => setPhase("paid")}
          onSettled={() => setSettled(true)}
        >
          <GlassSwap>{word()}</GlassSwap>
        </GlassSweep>
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts().sweep.caption}</Caption>
    </>
  );
}

type Drag = "pull" | "move";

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

interface Look {
  readonly preset: LensPreset | null;
  readonly lens: LensSettings;
}

/** The settings of every stage of the tab: the lens, what a held glass does, the tempo of labels. */
function SettingsPanel(props: {
  readonly look: Look;
  readonly drag: Drag;
  readonly tempo: SwapTempo;
  readonly onLook: (look: Look) => void;
  readonly onDrag: (drag: Drag) => void;
  readonly onHome: () => void;
  readonly onTempo: (tempo: SwapTempo) => void;
}) {
  const settings = () => texts().settings;
  const shown = (key: keyof LensSettings, value: number): string => {
    if (key === "mag") return settings().times(value);
    if (key === "disp" || key === "tint") return settings().percent(value);
    if (key === "frost" && value === 0) return settings().off;
    return settings().pixels(value);
  };
  return (
    <div class="grid gap-5">
      <RadioGroup
        label={settings().lens}
        orientation="horizontal"
        options={PRESETS.map((value) => ({ value, label: settings().presets[value] }))}
        value={props.look.preset ?? ""}
        onChange={(value) => {
          const chosen = PRESETS.find((key) => key === value);
          if (chosen !== undefined) props.onLook({ preset: chosen, lens: LENS_PRESETS[chosen] });
        }}
      />
      <div class="grid gap-x-8 gap-y-4 sm:grid-cols-2">
        <For each={LENS_SLIDERS}>
          {([key, min, max, by]) => (
            <Slider
              label={settings()[key]}
              value={[props.look.lens[key]]}
              minValue={min}
              maxValue={max}
              step={by}
              format={(value) => shown(key, value)}
              onChange={(values) =>
                props.onLook({
                  preset: null,
                  lens: { ...props.look.lens, [key]: values[0] ?? min },
                })
              }
            />
          )}
        </For>
      </div>
      <div class="flex flex-wrap items-end justify-between gap-3 border-t pt-4">
        <RadioGroup
          label={settings().drag}
          orientation="horizontal"
          options={[
            { value: "pull", label: settings().pull },
            { value: "move", label: settings().move },
          ]}
          value={props.drag}
          onChange={(value) => props.onDrag(value === "move" ? "move" : "pull")}
        />
        <Button variant="outline" size="sm" onClick={() => props.onHome()}>
          {settings().home}
        </Button>
      </div>
      <RadioGroup
        class="border-t pt-4"
        label={settings().tempo}
        orientation="horizontal"
        description={settings().tempoHint}
        options={[
          { value: "default", label: settings().tempos.default },
          { value: "quick", label: settings().tempos.quick },
        ]}
        value={props.tempo}
        onChange={(value) => props.onTempo(value === "quick" ? "quick" : "default")}
      />
    </div>
  );
}

export function GlassSections() {
  const [brightness, setBrightness] = createSignal(40);
  const [look, setLook] = createSignal<Look>({ preset: "clear", lens: LENS_PRESETS.clear });
  const [drag, setDrag] = createSignal<Drag>("pull");
  const [home, setHome] = createSignal(0);
  const [tempo, setTempo] = createSignal<SwapTempo>("default");
  return (
    <GlassConfig lens={look().lens} pull={drag() === "pull"} tempo={tempo()}>
      <Section title={texts().settings.title}>
        <SettingsPanel
          look={look()}
          drag={drag()}
          tempo={tempo()}
          onLook={setLook}
          onDrag={setDrag}
          onHome={() => setHome((count) => count + 1)}
          onTempo={setTempo}
        />
      </Section>
      <Section title={texts().sections.button}>
        <Caption>{texts().stage}</Caption>
        <ButtonDemo move={drag() === "move"} home={home()} />
      </Section>
      <Section title={texts().sections.action}>
        {/* @bodyshell-example glass-stage glass-action-button */}
        <GlassStage class="flex h-[270px] items-center justify-center rounded-lg border">
          <Backdrop>
            <div class="absolute top-[10%] right-[8%] size-24 rounded-full bg-chart-2" />
            <div class="absolute right-0 bottom-[13%] left-0 h-6 bg-[repeating-linear-gradient(90deg,var(--foreground)_0_12px,transparent_12px_26px)]" />
          </Backdrop>
          <GlassActionButton labels={texts().action} onAction={simulate} />
        </GlassStage>
        {/* @bodyshell-example-end */}
        <Caption>{texts().action.caption}</Caption>
      </Section>
      <Section title={texts().sections.group}>
        {/* @bodyshell-example glass-button-group */}
        <GlassStage class="flex h-[270px] items-center justify-center rounded-lg border">
          <Backdrop>
            <div class="absolute inset-0 grid grid-cols-6">
              <div class="bg-chart-2" />
              <div class="bg-background" />
              <div class="bg-chart-1" />
              <div class="bg-foreground" />
              <div class="bg-chart-4" />
              <div class="bg-muted" />
            </div>
          </Backdrop>
          <GlassButtonGroup label={texts().group.label}>
            <GlassButtonGroupBody material="inverse">
              <GlassButtonGroupItem
                icon={<ArrowLeftIcon aria-hidden="true" />}
                label={texts().group.back}
                reveal
              />
            </GlassButtonGroupBody>
            <GlassButtonGroupBody material="surface">
              <GlassButtonGroupItem
                icon={<ArchiveIcon aria-hidden="true" />}
                label={texts().group.archive}
                reveal
                keep
              />
              <GlassButtonGroupItem
                icon={<FlagIcon aria-hidden="true" />}
                label={texts().group.report}
                reveal
                keep
              />
            </GlassButtonGroupBody>
            <GlassButtonGroupBody material="clear">
              <GlassButtonGroupItem
                icon={<ClockIcon aria-hidden="true" />}
                label={texts().group.snooze}
                reveal
              />
            </GlassButtonGroupBody>
            <GlassButtonGroupBody material="surface">
              <GlassButtonGroupItem
                icon={<EllipsisIcon aria-hidden="true" />}
                label={texts().group.more}
              />
            </GlassButtonGroupBody>
          </GlassButtonGroup>
        </GlassStage>
        {/* @bodyshell-example-end */}
        <Caption>{texts().group.caption}</Caption>
      </Section>
      <Section title={texts().sections.slide}>
        {/* @bodyshell-example glass-slide-to-confirm */}
        <GlassStage class="flex h-[270px] items-center justify-center rounded-lg border">
          <Backdrop>
            <div class="absolute top-[9%] right-[9%] size-14 rounded-full bg-chart-1" />
          </Backdrop>
          <GlassSlideToConfirm
            label={texts().slide.label}
            labels={texts().slide}
            onConfirm={simulate}
          />
        </GlassStage>
        {/* @bodyshell-example-end */}
        <Caption>{texts().slide.caption}</Caption>
      </Section>
      <Section title={texts().sections.tabs}>
        <TabsDemo />
        <Caption>{texts().tabs.caption}</Caption>
      </Section>
      <Section title={texts().sections.switch}>
        {/* @bodyshell-example glass-switch */}
        <GlassStage class="flex h-[270px] flex-col items-center justify-center gap-4.5 rounded-lg border">
          <Backdrop>
            <div class="absolute bottom-6 left-[12%] size-16 rounded-full bg-chart-3" />
          </Backdrop>
          <GlassSwitch
            class="w-55"
            defaultChecked
            label={texts().switches.notifications}
            description={texts().switches.banners}
          />
          <GlassSwitch class="w-55" color="var(--chart-3)" label={texts().switches.wifi} />
          <GlassSwitch
            class="w-55"
            defaultChecked
            color="var(--chart-4)"
            label={texts().switches.lowPower}
          />
        </GlassStage>
        {/* @bodyshell-example-end */}
        <Caption>{texts().switches.caption}</Caption>
      </Section>
      <Section title={texts().sections.checkbox}>
        {/* @bodyshell-example glass-checkbox */}
        <GlassStage class="flex h-[270px] flex-col items-center justify-center gap-4.5 rounded-lg border">
          <Backdrop>
            <div class="absolute top-6 right-[14%] h-12 w-24 rounded-full bg-chart-5" />
          </Backdrop>
          <GlassCheckbox class="w-55" defaultChecked label={texts().checkboxes.remember} />
          <GlassCheckbox class="w-55" shape="circle" label={texts().checkboxes.circle} />
          <GlassCheckbox
            class="w-55"
            defaultChecked
            color="var(--chart-5)"
            label={texts().checkboxes.copy}
          />
        </GlassStage>
        {/* @bodyshell-example-end */}
        <Caption>{texts().checkboxes.caption}</Caption>
      </Section>
      <Section title={texts().sections.slider}>
        {/* @bodyshell-example glass-slider */}
        <GlassStage class="flex h-[270px] flex-col items-center justify-center gap-4.5 rounded-lg border">
          <Backdrop>
            <div class="absolute top-8 left-[10%] size-14 rotate-12 rounded-xl bg-chart-4" />
          </Backdrop>
          <GlassSlider
            label={texts().sliders.brightness}
            value={brightness()}
            onValueChange={setBrightness}
            start={<MoonIcon aria-hidden="true" />}
            end={<SunIcon aria-hidden="true" />}
          />
          <GlassSlider label={texts().sliders.volume} defaultValue={60} color="var(--chart-2)" />
        </GlassStage>
        {/* @bodyshell-example-end */}
        <Caption>{texts().sliders.caption}</Caption>
      </Section>
      <Section title={texts().sections.card}>
        <CardDemo />
      </Section>
      <Section title={texts().sections.badge}>
        {/* @bodyshell-example glass-badge */}
        <GlassStage class="h-[270px] rounded-lg border">
          <Backdrop />
          <div class="absolute top-6 left-1/2 w-[min(280px,86%)] -translate-x-1/2 rounded-3xl border bg-card px-5 py-4 text-card-foreground">
            <p class="text-[22px] font-bold tracking-tight">{texts().badge.month}</p>
            <p class="mt-1.5 text-sm leading-snug text-muted-foreground">{texts().badge.news}</p>
            <GlassBadge
              text={texts().badge.fresh}
              color="var(--destructive)"
              ink="var(--background)"
              class="absolute -top-2.5 -right-2.5"
            />
          </div>
          <div class="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-7.5">
            <div class="relative size-16 rounded-[20px] bg-chart-4">
              <GlassBadge
                text={texts().badge.beta}
                color="var(--foreground)"
                ink="var(--background)"
                dot="var(--chart-4)"
                class="absolute -top-2 -right-3"
              />
            </div>
            <div class="relative size-16 rounded-[20px] bg-chart-5">
              <GlassBadge
                text={texts().badge.live}
                color="var(--background)"
                ink="var(--foreground)"
                dot="var(--chart-5)"
                class="absolute -top-2 -right-3"
              />
            </div>
            <div class="relative size-16 rounded-[20px] bg-chart-1">
              <GlassBadge text={texts().badge.pro} class="absolute -top-2 -right-3" />
            </div>
          </div>
        </GlassStage>
        {/* @bodyshell-example-end */}
        <Caption>{texts().badge.caption}</Caption>
      </Section>
      <Section title={texts().sections.input}>
        <InputDemo />
      </Section>
      <Section title={texts().sections.dialog}>
        <DialogDemo />
      </Section>
      <Section title={texts().sections.select}>
        <SelectDemo />
      </Section>
      <Section title={texts().sections.dropdown}>
        <DropdownDemo />
      </Section>
      <Section title={texts().sections.popover}>
        <PopoverDemo />
      </Section>
      <Section title={texts().sections.menu}>
        <MenuDemo />
      </Section>
      <Section title={texts().sections.search}>
        <SearchDemo />
      </Section>
      <Section title={texts().sections.accordion}>
        {/* @bodyshell-example glass-accordion */}
        <GlassStage class="flex h-[370px] items-center justify-center rounded-lg border">
          <Backdrop>
            <div class="absolute top-8 right-[20%] size-24 rounded-full bg-chart-7" />
            <div class="absolute bottom-6 left-[30%] h-16 w-44 rounded-full bg-chart-2" />
          </Backdrop>
          <GlassAccordion
            label={texts().accordion.label}
            labels={{
              previous: texts().accordion.previous,
              next: texts().accordion.next,
              close: texts().accordion.close,
            }}
            items={texts().accordion.steps.map((step, index) => ({
              value: String(index),
              label: step.title,
              icon: ThinCirclePlus,
              content: (
                <p>
                  <b>{step.title}.</b> {step.text}
                </p>
              ),
            }))}
          />
        </GlassStage>
        {/* @bodyshell-example-end */}
        <Caption>{texts().accordion.caption}</Caption>
      </Section>
      <Section title={texts().sections.tiles}>
        {/* @bodyshell-example glass-accordion-tiles */}
        <GlassStage class="flex h-[330px] items-center justify-center rounded-lg border">
          <Backdrop>
            <div class="absolute top-6 left-[8%] size-24 rounded-full bg-chart-4" />
            <div class="absolute right-[6%] bottom-10 h-20 w-36 rotate-12 rounded-2xl bg-chart-5" />
          </Backdrop>
          <GlassAccordionTiles
            defaultValue="0"
            items={texts().tiles.items.map((item, index) => ({
              value: String(index),
              title: item.title,
              content: <p>{item.text}</p>,
            }))}
          />
        </GlassStage>
        {/* @bodyshell-example-end */}
        <Caption>{texts().tiles.caption}</Caption>
      </Section>
      <Section title={texts().sections.toast}>
        <ToastDemo />
      </Section>
      <Section title={texts().sections.sweep}>
        <SweepDemo />
      </Section>
    </GlassConfig>
  );
}
