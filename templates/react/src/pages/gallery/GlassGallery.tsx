// The gallery's glass sections: each glass component on its own stage, over a backdrop drawn from the
// theme's tokens (a faint grid and shapes in the chart colours), so the glass has something to bend.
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
  Trash2,
  Users,
  Zap,
} from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";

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
import { GlassSweep, type GlassSweepColors, type GlassSweepHandle } from "../../components/ui/glass-sweep.tsx";
import { GlassSwitch } from "../../components/ui/glass-switch.tsx";
import { GlassTabs } from "../../components/ui/glass-tabs.tsx";
import { GlassToaster, type GlassToasterHandle } from "../../components/ui/glass-toast.tsx";
import { type LensPreset, type LensSettings, LENS_PRESETS } from "../../components/ui/lib/glass/lens.ts";
import { clamp, SPR, spring, step, type SwapTempo } from "../../components/ui/lib/glass/motion.ts";
import type { Part, Stage } from "../../components/ui/lib/glass/stage.ts";
import { type SegmentedOption, SegmentedControl } from "../../components/ui/segmented-control.tsx";
import { Slider } from "../../components/ui/slider.tsx";
import { useI18n } from "../../i18n/index.ts";
import { Caption, Section } from "./parts.tsx";

/** A simulated action: it takes a moment, then succeeds. */
const simulate = () => new Promise<void>((resolve) => setTimeout(resolve, 1400));

/** What the glass lies over: a faint grid on the muted colour, and the shapes given. */
function Backdrop({ children }: { readonly children?: ReactNode }) {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 bg-muted bg-[linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] bg-size-[32px_32px] bg-center"
    >
      {children}
    </div>
  );
}

/** The two glass buttons: the wide one's label and the round one's icon change when pressed, then come back. */
function ButtonDemo({ move, home }: { readonly move: boolean; readonly home: number }) {
  const { t } = useI18n();
  const texts = t.gallery.glassDemo.button;
  const [count, setCount] = useState(0);
  const [done, setDone] = useState<readonly [boolean, boolean]>([false, false]);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((timer) => clearTimeout(timer)), []);
  const answer = (which: 0 | 1) => {
    setCount((value) => value + 1);
    setDone((value) => (which === 0 ? [true, value[1]] : [value[0], true]));
    clearTimeout(timers.current[which]);
    timers.current[which] = window.setTimeout(
      () => setDone((value) => (which === 0 ? [false, value[1]] : [value[0], false])),
      1600,
    );
  };
  return (
    <>
      <GlassStage className="flex h-80 items-center justify-center rounded-lg border">
        <Backdrop>
          <div className="absolute top-[12%] left-[8%] size-28 rounded-full bg-chart-1" />
          <div className="absolute top-[52%] left-[30%] h-24 w-40 -rotate-12 rounded-2xl bg-chart-2" />
          <div className="absolute top-[14%] right-[10%] size-32 rounded-3xl bg-chart-3" />
          <div className="absolute right-[22%] bottom-[10%] size-20 rounded-full bg-chart-4" />
          <div className="absolute bottom-[8%] left-[6%] h-10 w-24 rounded-md bg-foreground" />
        </Backdrop>
        <PairMover move={move} home={home}>
          {/* @bodyshell-example glass-button glass-swap */}
          <GlassButton className="h-16 w-50" onClick={() => answer(0)}>
            <GlassSwap>{done[0] ? texts.done : texts.rest}</GlassSwap>
          </GlassButton>
          <GlassButton
            className="size-16 px-0"
            aria-label={done[1] ? texts.added : texts.add}
            onClick={() => answer(1)}
          >
            <GlassSwap swapKey={done[1] ? "check" : "plus"}>
              {done[1] ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
            </GlassSwap>
          </GlassButton>
          {/* @bodyshell-example-end */}
        </PairMover>
      </GlassStage>
      <Caption>
        {texts.caption} {texts.count(count)}
      </Caption>
    </>
  );
}

/** The figure over the tabs changes letter by letter with the range chosen. */
function TabsDemo() {
  const { t } = useI18n();
  const texts = t.gallery.glassDemo.tabs;
  const [range, setRange] = useState<"day" | "week" | "month" | "year">("week");
  const ranges = ["day", "week", "month", "year"] as const;
  return (
    <GlassStage className="flex h-[270px] items-center justify-center rounded-lg border">
      <Backdrop>
        <div className="absolute top-6 left-[10%] h-16 w-28 rounded-full bg-chart-5" />
        <div className="absolute right-[12%] bottom-8 size-20 rotate-12 rounded-2xl bg-chart-1" />
      </Backdrop>
      <div className="relative flex flex-col items-center gap-4">
        <div data-glass-skip="" className="relative z-2 grid justify-items-center gap-1 text-foreground">
          <p className="flex items-baseline gap-1.5">
            <GlassSwap className="text-5xl leading-none font-semibold tabular-nums">{texts.figures[range]}</GlassSwap>
            <span className="text-xl font-medium text-muted-foreground">{texts.unit}</span>
          </p>
          <p className="text-sm text-muted-foreground">{texts.distance[range]}</p>
        </div>
        {/* @bodyshell-example glass-tabs */}
        <GlassTabs
          label={texts.label}
          options={ranges.map((value) => ({ value, label: texts[value] }))}
          value={range}
          onValueChange={(value) => {
            const next = ranges.find((entry) => entry === value);
            if (next) setRange(next);
          }}
        />
        {/* @bodyshell-example-end */}
      </div>
    </GlassStage>
  );
}

/** The two cards: the weather and today's agenda (the second shows on a wide stage only). */
function CardDemo() {
  const { t, language } = useI18n();
  const texts = t.gallery.glassDemo.card;
  const now = new Date();
  const capsules = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-5", "bg-chart-4", "bg-chart-7"];
  return (
    <>
      {/* @bodyshell-example glass-card */}
      <GlassStage className="flex h-75 items-center justify-center gap-5 rounded-lg border">
        <Backdrop>
          {[0, 1].map((row) => (
            <div
              key={row}
              className={`absolute left-0 flex gap-3 ${row === 0 ? "bottom-[calc(50%+6px)]" : "top-[calc(50%+6px)]"}`}
            >
              {Array.from({ length: 16 }, (_, index) => (
                <div
                  key={index}
                  className={`h-24 w-12 shrink-0 rounded-full ${capsules[(index + row * 3) % capsules.length]}`}
                />
              ))}
            </div>
          ))}
          <div className="absolute inset-y-0 left-0 w-[10%] bg-linear-to-r from-muted to-transparent" />
          <div className="absolute inset-y-0 right-0 w-[10%] bg-linear-to-l from-muted to-transparent" />
        </Backdrop>
        <GlassCard role="group" aria-label={texts.weather} className="size-44 p-4">
          <p className="text-[13px] font-semibold">{texts.city}</p>
          <p className="mt-1 text-[44px] leading-none font-light tracking-tighter">{texts.temperature}</p>
          <p className="mt-auto flex flex-col gap-1 text-xs font-semibold">
            <Cloud aria-hidden="true" className="size-4" />
            {texts.sky}
          </p>
          <p className="text-xs font-semibold text-muted-foreground">{texts.range}</p>
        </GlassCard>
        <GlassCard role="group" aria-label={texts.today} className="h-44 w-64 gap-1.5 p-5 max-[560px]:hidden">
          <p className="text-sm font-semibold text-destructive">
            {now.toLocaleDateString(language, { weekday: "long" })}
          </p>
          <p className="text-[34px] leading-none font-semibold tracking-tighter">{now.getDate()}</p>
          {(
            [
              [texts.review, texts.reviewWhen, "bg-chart-1"],
              [texts.launch, texts.launchWhen, "bg-chart-2"],
            ] as const
          ).map(([title, when, mark]) => (
            <div key={title} className="mt-1 flex gap-2">
              <i className={`w-1 shrink-0 rounded-sm ${mark}`} />
              <span>
                <b className="block text-[13px] leading-snug font-semibold">{title}</b>
                <small className="block text-[11px] leading-snug font-medium text-muted-foreground">{when}</small>
              </span>
            </div>
          ))}
        </GlassCard>
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts.caption}</Caption>
    </>
  );
}

/** A field and its button: subscribe with a wrong address and the field shakes. */
function InputDemo() {
  const { t } = useI18n();
  const texts = t.gallery.glassDemo.input;
  const [done, setDone] = useState(false);
  return (
    <>
      {/* @bodyshell-example glass-input */}
      <GlassStage className="flex h-[270px] items-center justify-center rounded-lg border">
        <Backdrop>
          <div className="absolute top-6 left-[12%] size-16 rounded-full bg-chart-1" />
          <div className="absolute right-[10%] bottom-8 h-12 w-28 rounded-full bg-chart-4" />
        </Backdrop>
        <form
          noValidate
          className="flex w-[min(330px,100%-32px)] items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const field = event.currentTarget.elements.namedItem("email");
            if (field instanceof HTMLInputElement && field.checkValidity()) setDone(true);
          }}
        >
          <GlassInput
            className="flex-1"
            name="email"
            type="email"
            required
            autoComplete="email"
            label={texts.label}
            placeholder={texts.placeholder}
            clearLabel={texts.clear}
            icon={<Mail aria-hidden="true" />}
            invalidMessage={(validity) => (validity.valueMissing ? texts.missing : texts.invalid)}
            onInput={() => setDone(false)}
          />
          <GlassButton type="submit" cover={0.6} className="h-10 min-w-0 px-4 text-sm">
            <GlassSwap>{done ? texts.subscribed : texts.subscribe}</GlassSwap>
          </GlassButton>
        </form>
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts.caption}</Caption>
    </>
  );
}

/** A board's name, renamed in a dialog. */
function DialogDemo() {
  const { t } = useI18n();
  const texts = t.gallery.glassDemo.dialog;
  const [open, setOpen] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const shown = name ?? texts.name;
  const choice =
    "h-12 flex-[1_1_calc(50%-5px)] cursor-pointer rounded-full border-0 px-5 text-[15px] leading-none font-semibold transition-[background-color,scale,filter] duration-150 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-97 motion-reduce:active:scale-100";
  return (
    <>
      {/* @bodyshell-example glass-dialog */}
      <GlassStage className="flex h-[270px] items-center justify-center rounded-lg border">
        <Backdrop>
          <div className="absolute top-8 left-[14%] h-20 w-32 -rotate-6 rounded-2xl bg-chart-2" />
          <div className="absolute right-[12%] bottom-6 size-20 rounded-full bg-chart-3" />
        </Backdrop>
        <GlassDialog
          open={open}
          onOpenChange={setOpen}
          trigger={
            <>
              <Pencil aria-hidden="true" />
              <GlassSwap>{shown}</GlassSwap>
            </>
          }
          title={texts.title}
          description={texts.description}
        >
          <form
            className="contents"
            onSubmit={(event) => {
              event.preventDefault();
              const value = String(new FormData(event.currentTarget).get("name") ?? "").trim();
              if (!value) return;
              setName(value);
              setOpen(false);
            }}
          >
            <input
              key={String(open)}
              name="name"
              aria-label={texts.field}
              required
              defaultValue={shown}
              className="-mx-2 h-12 rounded-full border-0 bg-foreground/8 px-5 text-inherit outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
            <div className="-mx-2 mt-2.5 flex flex-wrap-reverse gap-2.5">
              <button
                type="button"
                data-glass-close=""
                onClick={() => setOpen(false)}
                className={`${choice} bg-foreground/10 text-foreground hover:bg-foreground/15`}
              >
                {texts.cancel}
              </button>
              <button
                type="submit"
                data-glass-close=""
                className={`${choice} bg-primary text-primary-foreground hover:brightness-95`}
              >
                {texts.save}
              </button>
            </div>
          </form>
        </GlassDialog>
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts.caption}</Caption>
    </>
  );
}

/** A delivery speed, one of them closed today. */
function SelectDemo() {
  const { t } = useI18n();
  const texts = t.gallery.glassDemo.select;
  return (
    <>
      {/* @bodyshell-example glass-select */}
      <GlassStage className="flex h-[330px] items-start justify-center rounded-lg border pt-11">
        <Backdrop>
          <div className="absolute bottom-8 left-[10%] size-24 rounded-full bg-chart-5" />
          <div className="absolute top-[40%] right-[8%] h-16 w-36 rotate-12 rounded-2xl bg-chart-1" />
        </Backdrop>
        <GlassSelect
          label={texts.label}
          placeholder={texts.placeholder}
          options={[
            { value: "standard", label: texts.standard },
            { value: "express", label: texts.express },
            { value: "same-day", label: texts.sameDay },
            { value: "pickup", label: texts.pickup, disabled: true },
          ]}
        />
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts.caption}</Caption>
    </>
  );
}

/** A menu of actions on a board. */
function DropdownDemo() {
  const { t } = useI18n();
  const texts = t.gallery.glassDemo;
  return (
    <>
      {/* @bodyshell-example glass-dropdown-menu */}
      <GlassStage className="flex h-[330px] items-center justify-center rounded-lg border">
        <Backdrop>
          <div className="absolute top-6 right-[14%] size-20 rounded-full bg-chart-2" />
          <div className="absolute bottom-6 left-[12%] h-14 w-32 rounded-full bg-chart-7" />
        </Backdrop>
        <GlassDropdownMenu
          label={texts.dropdown.options}
          trigger={
            <>
              <GlassSwap>{texts.dropdown.options}</GlassSwap>
              <ChevronDown aria-hidden="true" className="text-muted-foreground" />
            </>
          }
          items={[
            { label: texts.dropdown.rename, icon: <Pencil aria-hidden="true" /> },
            { label: texts.dropdown.duplicate, icon: <Copy aria-hidden="true" /> },
            { label: texts.dropdown.share, icon: <Share aria-hidden="true" /> },
            "separator",
            { label: texts.dropdown.delete, icon: <Trash2 aria-hidden="true" />, danger: true },
          ]}
        />
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts.dropdown.caption}</Caption>
    </>
  );
}

/** A reminder: the time picked becomes the button's label. */
function PopoverDemo() {
  const { t } = useI18n();
  const texts = t.gallery.glassDemo;
  const [when, setWhen] = useState<"hour" | "tonight" | "tomorrow" | null>(null);
  const icons = {
    hour: <Clock aria-hidden="true" />,
    tonight: <Moon aria-hidden="true" />,
    tomorrow: <Sunrise aria-hidden="true" />,
  };
  return (
    <>
      {/* @bodyshell-example glass-popover */}
      <GlassStage className="flex h-[330px] items-center justify-center rounded-lg border">
        <Backdrop>
          <div className="absolute top-8 left-[10%] size-24 rotate-12 rounded-3xl bg-chart-4" />
          <div className="absolute right-[10%] bottom-10 size-16 rounded-full bg-chart-1" />
        </Backdrop>
        <GlassPopover
          trigger={
            <>
              <AlarmClock aria-hidden="true" />
              <GlassSwap>{when ? texts.popover[when] : texts.popover.remind}</GlassSwap>
            </>
          }
          title={texts.popover.remind}
          description={texts.popover.description}
        >
          <div className="flex flex-col items-start gap-1.5">
            {(["hour", "tonight", "tomorrow"] as const).map((key) => (
              <button
                key={key}
                type="button"
                data-glass-close=""
                onClick={() => setWhen(key)}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border-0 bg-foreground/10 px-4 text-sm leading-none font-semibold text-foreground transition-[background-color,scale] duration-150 outline-none hover:bg-foreground/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-97 motion-reduce:active:scale-100 [&_svg]:size-4"
              >
                {icons[key]}
                {texts.popover[key]}
              </button>
            ))}
          </div>
        </GlassPopover>
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts.popover.caption}</Caption>
    </>
  );
}

/** A menu of what to do with a track, with a submenu of where to move it. */
function MenuDemo() {
  const { t } = useI18n();
  const texts = t.gallery.glassDemo;
  return (
    <>
      {/* @bodyshell-example glass-menu */}
      <GlassStage className="flex h-[370px] items-start justify-center rounded-lg border pt-11">
        <Backdrop>
          <div className="absolute top-[30%] left-[8%] h-24 w-40 -rotate-6 rounded-2xl bg-chart-3" />
          <div className="absolute right-[8%] bottom-8 size-24 rounded-full bg-chart-5" />
        </Backdrop>
        <GlassMenu
          label={texts.menu.more}
          icon={<Ellipsis aria-hidden="true" />}
          items={[
            { label: texts.menu.save, icon: <Bookmark aria-hidden="true" /> },
            { label: texts.menu.share, icon: <Share aria-hidden="true" /> },
            { label: texts.menu.download, icon: <Download aria-hidden="true" /> },
            {
              label: texts.menu.move,
              icon: <Folder aria-hidden="true" />,
              items: [{ label: texts.menu.favourites }, { label: texts.menu.archive }, { label: texts.menu.newFolder }],
            },
            "separator",
            { label: texts.menu.delete, icon: <Trash2 aria-hidden="true" />, danger: true },
          ]}
        />
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts.menu.caption}</Caption>
    </>
  );
}

/** A search over four layers: apps, files, people and actions. */
function SearchDemo() {
  const { t } = useI18n();
  const texts = t.gallery.glassDemo.search;
  const [opened, setOpened] = useState<string | null>(null);
  const layers = useMemo<GlassSearchLayer[]>(
    () => [
      {
        value: "apps",
        label: texts.apps,
        icon: <LayoutGrid aria-hidden="true" />,
        items: texts.appItems.map((label) => ({ label })),
      },
      { value: "files", label: texts.files, icon: <Folder aria-hidden="true" />, items: texts.fileItems },
      { value: "people", label: texts.people, icon: <Users aria-hidden="true" />, items: texts.peopleItems },
      {
        value: "actions",
        label: texts.actions,
        icon: <Zap aria-hidden="true" />,
        items: texts.actionItems.map((label) => ({ label })),
      },
    ],
    [texts],
  );
  return (
    <>
      {/* @bodyshell-example glass-search */}
      <GlassStage className="flex h-[330px] items-start justify-center rounded-lg border pt-11">
        <Backdrop>
          <div className="absolute bottom-10 left-[16%] size-20 rounded-full bg-chart-1" />
          <div className="absolute right-[12%] bottom-6 h-24 w-36 rotate-6 rounded-3xl bg-chart-2" />
        </Backdrop>
        <GlassSearch
          layers={layers}
          label={texts.label}
          placeholder={opened ? texts.opened(opened) : texts.placeholder}
          resultsLabel={texts.results}
          emptyText={texts.none}
          onRun={(item) => setOpened(item.label)}
        />
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts.caption}</Caption>
    </>
  );
}

/** Toasts that arrive on the stage when the button is pressed. */
function ToastDemo() {
  const { t } = useI18n();
  const texts = t.gallery.glassDemo.toast;
  const toaster = useRef<GlassToasterHandle>(null);
  const next = useRef(0);
  return (
    <>
      {/* @bodyshell-example glass-toast */}
      <GlassStage className="flex h-[430px] items-end justify-center rounded-lg border pb-7">
        <Backdrop>
          <div className="absolute top-[20%] left-[8%] size-28 rounded-full bg-chart-3" />
          <div className="absolute right-[6%] bottom-[30%] h-20 w-40 -rotate-12 rounded-2xl bg-chart-4" />
        </Backdrop>
        <GlassButton
          cover={0.6}
          className="h-12 px-[22px] text-[15px] [&_svg]:size-4"
          onClick={() => {
            const item = texts.items[next.current++ % texts.items.length];
            if (item)
              toaster.current?.notify({ title: item.title, description: item.text, action: { label: item.action } });
          }}
        >
          <Bell aria-hidden="true" />
          {texts.notify}
        </GlassButton>
        <GlassToaster
          ref={toaster}
          label={texts.region}
          labels={{ title: texts.title, showLess: texts.showLess, clear: texts.clear }}
        />
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts.caption}</Caption>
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
  const { t } = useI18n();
  const texts = t.gallery.glassDemo.sweep;
  const sweep = useRef<GlassSweepHandle>(null);
  const [phase, setPhase] = useState<"idle" | "paying" | "paid">("idle");
  const [settled, setSettled] = useState(false);
  return (
    <>
      {/* @bodyshell-example glass-sweep */}
      <GlassStage className="flex h-75 items-end justify-center rounded-lg border pb-10">
        <Backdrop />
        <div className="absolute inset-x-0 top-14 flex flex-col items-center gap-1.5 text-foreground">
          {phase === "paid" ? (
            <p className="text-[52px] leading-none font-bold tracking-[-.03em] text-success">{texts.paid}</p>
          ) : (
            <>
              <p className="text-[52px] leading-none font-bold tracking-[-.03em]">{texts.price}</p>
              <p className="text-[15px] text-muted-foreground">{texts.order}</p>
            </>
          )}
        </div>
        {phase === "paid" && settled ? (
          <button
            type="button"
            data-glass-skip=""
            onClick={() => {
              setSettled(false);
              void sweep.current?.turn({ from: "top", work: 300, change: () => setPhase("idle") });
            }}
            className="absolute top-[120px] left-1/2 z-2 -translate-x-1/2 cursor-pointer border-0 bg-transparent px-2 py-1 text-[15px] text-primary underline outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {texts.back}
          </button>
        ) : null}
        <GlassSweep
          ref={sweep}
          colors={SUCCESS}
          aria-disabled={phase === "paid"}
          onAction={() => {
            setPhase("paying");
            return simulate();
          }}
          onTurn={() => setPhase("paid")}
          onSettled={() => setSettled(true)}
        >
          <GlassSwap>{phase === "idle" ? texts.pay : phase === "paying" ? texts.paying : texts.paid}</GlassSwap>
        </GlassSweep>
      </GlassStage>
      {/* @bodyshell-example-end */}
      <Caption>{texts.caption}</Caption>
    </>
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
function PairMover({
  move,
  home,
  children,
}: {
  readonly move: boolean;
  readonly home: number;
  readonly children: ReactNode;
}) {
  const stage = useGlassStage();
  const element = useRef<HTMLDivElement>(null);
  const [part] = useState(() => new PairPart(stage));
  const moving = useRef(move);

  useEffect(() => {
    moving.current = move;
  }, [move]);

  useEffect(() => {
    const root = element.current;
    if (root === null) return;
    part.element = root;
    const remove = stage.add(part, true);
    let grab: { id: number; x: number; y: number; from: readonly [number, number]; dragged: boolean } | null = null;
    let swallow = false;
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || !(event.target instanceof Element) || event.target.closest("button") === null) return;
      grab = { id: event.pointerId, x: event.clientX, y: event.clientY, from: [...part.goal], dragged: false };
      swallow = false;
    };
    const drag = (event: PointerEvent) => {
      if (grab === null || event.pointerId !== grab.id || !moving.current) return;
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
    return () => {
      remove();
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("pointermove", drag);
      root.removeEventListener("pointerup", up);
      root.removeEventListener("pointercancel", up);
      root.removeEventListener("click", click, true);
      root.removeEventListener("keydown", keys);
      root.style.translate = "";
      part.element = null;
    };
  }, [stage, part]);

  useEffect(() => {
    if (home > 0) part.aim(0, 0);
  }, [part, home]);

  return (
    <div ref={element} data-glass-skip="" className="relative z-2 flex items-center gap-2.5">
      {children}
    </div>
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

/** The settings of every stage of the gallery: the lens, what a held glass does, the tempo of labels. */
function SettingsPanel({
  preset,
  lens,
  drag,
  tempo,
  onLook,
  onDrag,
  onHome,
  onTempo,
}: {
  readonly preset: LensPreset | null;
  readonly lens: LensSettings;
  readonly drag: Drag;
  readonly tempo: SwapTempo;
  readonly onLook: (preset: LensPreset | null, lens: LensSettings) => void;
  readonly onDrag: (drag: Drag) => void;
  readonly onHome: () => void;
  readonly onTempo: (tempo: SwapTempo) => void;
}) {
  const { t } = useI18n();
  const texts = t.gallery.glassDemo.settings;
  const shown = (key: keyof LensSettings, value: number): string => {
    if (key === "mag") return texts.times(value);
    if (key === "disp" || key === "tint") return texts.percent(value);
    if (key === "frost" && value === 0) return texts.off;
    return texts.pixels(value);
  };
  const presets: SegmentedOption[] = PRESETS.map((value) => ({ value, label: texts.presets[value] }));
  const drags: SegmentedOption[] = [
    { value: "pull", label: texts.pull },
    { value: "move", label: texts.move },
  ];
  const tempos: SegmentedOption[] = [
    { value: "default", label: texts.tempos.default },
    { value: "quick", label: texts.tempos.quick },
  ];
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">{texts.lens}</h3>
        <SegmentedControl
          label={texts.lens}
          options={presets}
          value={preset ?? ""}
          onValueChange={(value) => {
            const chosen = PRESETS.find((key) => key === value);
            if (chosen !== undefined) onLook(chosen, LENS_PRESETS[chosen]);
          }}
        />
      </div>
      <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {LENS_SLIDERS.map(([key, min, max, by]) => (
          <div key={key} className="grid gap-2">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span>{texts[key]}</span>
              <output className="text-muted-foreground tabular-nums">{shown(key, lens[key])}</output>
            </div>
            <Slider
              className="w-full"
              label={texts[key]}
              value={lens[key]}
              min={min}
              max={max}
              step={by}
              onValueChange={(value) => onLook(null, { ...lens, [key]: value })}
            />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <h3 className="text-sm font-semibold">{texts.drag}</h3>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            label={texts.drag}
            options={drags}
            value={drag}
            onValueChange={(value) => onDrag(value === "move" ? "move" : "pull")}
          />
          <Button variant="outline" size="sm" onClick={onHome}>
            {texts.home}
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <div className="grid max-w-prose gap-1">
          <h3 className="text-sm font-semibold">{texts.tempo}</h3>
          <p className="text-xs text-muted-foreground">{texts.tempoHint}</p>
        </div>
        <SegmentedControl
          label={texts.tempo}
          options={tempos}
          value={tempo}
          onValueChange={(value) => onTempo(value === "quick" ? "quick" : "default")}
        />
      </div>
    </div>
  );
}

export function GlassGallery() {
  const { t } = useI18n();
  const texts = t.gallery.glassDemo;
  const [brightness, setBrightness] = useState(40);
  const [look, setLook] = useState<{ readonly preset: LensPreset | null; readonly lens: LensSettings }>({
    preset: "clear",
    lens: LENS_PRESETS.clear,
  });
  const [drag, setDrag] = useState<Drag>("pull");
  const [home, setHome] = useState(0);
  const [tempo, setTempo] = useState<SwapTempo>("default");
  return (
    <GlassConfig lens={look.lens} pull={drag === "pull"} tempo={tempo}>
      <Section title={texts.settings.title}>
        <SettingsPanel
          preset={look.preset}
          lens={look.lens}
          drag={drag}
          tempo={tempo}
          onLook={(preset, lens) => setLook({ preset, lens })}
          onDrag={setDrag}
          onHome={() => setHome((count) => count + 1)}
          onTempo={setTempo}
        />
      </Section>
      <Section title={texts.sections.button}>
        <Caption>{texts.stage}</Caption>
        <ButtonDemo move={drag === "move"} home={home} />
      </Section>
      <Section title={texts.sections.action}>
        {/* @bodyshell-example glass-stage glass-action-button */}
        <GlassStage className="flex h-[270px] items-center justify-center rounded-lg border">
          <Backdrop>
            <div className="absolute top-[10%] right-[8%] size-24 rounded-full bg-chart-2" />
            <div className="absolute right-0 bottom-[13%] left-0 h-6 bg-[repeating-linear-gradient(90deg,var(--foreground)_0_12px,transparent_12px_26px)]" />
          </Backdrop>
          <GlassActionButton labels={texts.action} onAction={simulate} />
        </GlassStage>
        {/* @bodyshell-example-end */}
        <Caption>{texts.action.caption}</Caption>
      </Section>
      <Section title={texts.sections.group}>
        {/* @bodyshell-example glass-button-group */}
        <GlassStage className="flex h-[270px] items-center justify-center rounded-lg border">
          <Backdrop>
            <div className="absolute inset-0 grid grid-cols-6">
              <div className="bg-chart-2" />
              <div className="bg-background" />
              <div className="bg-chart-1" />
              <div className="bg-foreground" />
              <div className="bg-chart-4" />
              <div className="bg-muted" />
            </div>
          </Backdrop>
          <GlassButtonGroup label={texts.group.label}>
            <GlassButtonGroupBody material="inverse">
              <GlassButtonGroupItem icon={<ArrowLeft aria-hidden="true" />} label={texts.group.back} reveal />
            </GlassButtonGroupBody>
            <GlassButtonGroupBody material="surface">
              <GlassButtonGroupItem icon={<Archive aria-hidden="true" />} label={texts.group.archive} reveal keep />
              <GlassButtonGroupItem icon={<Flag aria-hidden="true" />} label={texts.group.report} reveal keep />
            </GlassButtonGroupBody>
            <GlassButtonGroupBody material="clear">
              <GlassButtonGroupItem icon={<Clock aria-hidden="true" />} label={texts.group.snooze} reveal />
            </GlassButtonGroupBody>
            <GlassButtonGroupBody material="surface">
              <GlassButtonGroupItem icon={<Ellipsis aria-hidden="true" />} label={texts.group.more} />
            </GlassButtonGroupBody>
          </GlassButtonGroup>
        </GlassStage>
        {/* @bodyshell-example-end */}
        <Caption>{texts.group.caption}</Caption>
      </Section>
      <Section title={texts.sections.slide}>
        {/* @bodyshell-example glass-slide-to-confirm */}
        <GlassStage className="flex h-[270px] items-center justify-center rounded-lg border">
          <Backdrop>
            <div className="absolute top-[9%] right-[9%] size-14 rounded-full bg-chart-1" />
          </Backdrop>
          <GlassSlideToConfirm label={texts.slide.label} labels={texts.slide} onConfirm={simulate} />
        </GlassStage>
        {/* @bodyshell-example-end */}
        <Caption>{texts.slide.caption}</Caption>
      </Section>
      <Section title={texts.sections.tabs}>
        <TabsDemo />
        <Caption>{texts.tabs.caption}</Caption>
      </Section>
      <Section title={texts.sections.switch}>
        {/* @bodyshell-example glass-switch */}
        <GlassStage className="flex h-[270px] flex-col items-center justify-center gap-4.5 rounded-lg border">
          <Backdrop>
            <div className="absolute bottom-6 left-[12%] size-16 rounded-full bg-chart-3" />
          </Backdrop>
          <GlassSwitch
            className="w-55"
            defaultChecked
            label={texts.switches.notifications}
            description={texts.switches.banners}
          />
          <GlassSwitch className="w-55" color="var(--chart-3)" label={texts.switches.wifi} />
          <GlassSwitch className="w-55" defaultChecked color="var(--chart-4)" label={texts.switches.lowPower} />
        </GlassStage>
        {/* @bodyshell-example-end */}
        <Caption>{texts.switches.caption}</Caption>
      </Section>
      <Section title={texts.sections.checkbox}>
        {/* @bodyshell-example glass-checkbox */}
        <GlassStage className="flex h-[270px] flex-col items-center justify-center gap-4.5 rounded-lg border">
          <Backdrop>
            <div className="absolute top-6 right-[14%] h-12 w-24 rounded-full bg-chart-5" />
          </Backdrop>
          <GlassCheckbox className="w-55" defaultChecked label={texts.checkboxes.remember} />
          <GlassCheckbox className="w-55" shape="circle" label={texts.checkboxes.circle} />
          <GlassCheckbox className="w-55" defaultChecked color="var(--chart-5)" label={texts.checkboxes.copy} />
        </GlassStage>
        {/* @bodyshell-example-end */}
        <Caption>{texts.checkboxes.caption}</Caption>
      </Section>
      <Section title={texts.sections.slider}>
        {/* @bodyshell-example glass-slider */}
        <GlassStage className="flex h-[270px] flex-col items-center justify-center gap-4.5 rounded-lg border">
          <Backdrop>
            <div className="absolute top-8 left-[10%] size-14 rotate-12 rounded-xl bg-chart-4" />
          </Backdrop>
          <GlassSlider
            label={texts.sliders.brightness}
            value={brightness}
            onValueChange={setBrightness}
            start={<Moon aria-hidden="true" />}
            end={<Sun aria-hidden="true" />}
          />
          <GlassSlider label={texts.sliders.volume} defaultValue={60} color="var(--chart-2)" />
        </GlassStage>
        {/* @bodyshell-example-end */}
        <Caption>{texts.sliders.caption}</Caption>
      </Section>
      <Section title={texts.sections.card}>
        <CardDemo />
      </Section>
      <Section title={texts.sections.badge}>
        {/* @bodyshell-example glass-badge */}
        <GlassStage className="h-[270px] rounded-lg border">
          <Backdrop />
          <div className="absolute top-6 left-1/2 w-[min(280px,86%)] -translate-x-1/2 rounded-3xl border bg-card px-5 py-4 text-card-foreground">
            <p className="text-[22px] font-bold tracking-tight">{texts.badge.month}</p>
            <p className="mt-1.5 text-sm leading-snug text-muted-foreground">{texts.badge.news}</p>
            <GlassBadge
              text={texts.badge.fresh}
              color="var(--destructive)"
              ink="var(--background)"
              className="absolute -top-2.5 -right-2.5"
            />
          </div>
          <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-7.5">
            <div className="relative size-16 rounded-[20px] bg-chart-4">
              <GlassBadge
                text={texts.badge.beta}
                color="var(--foreground)"
                ink="var(--background)"
                dot="var(--chart-4)"
                className="absolute -top-2 -right-3"
              />
            </div>
            <div className="relative size-16 rounded-[20px] bg-chart-5">
              <GlassBadge
                text={texts.badge.live}
                color="var(--background)"
                ink="var(--foreground)"
                dot="var(--chart-5)"
                className="absolute -top-2 -right-3"
              />
            </div>
            <div className="relative size-16 rounded-[20px] bg-chart-1">
              <GlassBadge text={texts.badge.pro} className="absolute -top-2 -right-3" />
            </div>
          </div>
        </GlassStage>
        {/* @bodyshell-example-end */}
        <Caption>{texts.badge.caption}</Caption>
      </Section>
      <Section title={texts.sections.input}>
        <InputDemo />
      </Section>
      <Section title={texts.sections.dialog}>
        <DialogDemo />
      </Section>
      <Section title={texts.sections.select}>
        <SelectDemo />
      </Section>
      <Section title={texts.sections.dropdown}>
        <DropdownDemo />
      </Section>
      <Section title={texts.sections.popover}>
        <PopoverDemo />
      </Section>
      <Section title={texts.sections.menu}>
        <MenuDemo />
      </Section>
      <Section title={texts.sections.search}>
        <SearchDemo />
      </Section>
      <Section title={texts.sections.accordion}>
        {/* @bodyshell-example glass-accordion */}
        <GlassStage className="flex h-[370px] items-center justify-center rounded-lg border">
          <Backdrop>
            <div className="absolute top-8 right-[20%] size-24 rounded-full bg-chart-7" />
            <div className="absolute bottom-6 left-[30%] h-16 w-44 rounded-full bg-chart-2" />
          </Backdrop>
          <GlassAccordion
            label={texts.accordion.label}
            labels={{ previous: texts.accordion.previous, next: texts.accordion.next, close: texts.accordion.close }}
            items={texts.accordion.steps.map((step, index) => ({
              value: String(index),
              label: step.title,
              icon: <CirclePlus aria-hidden="true" strokeWidth={1.5} />,
              content: (
                <p>
                  <b>{step.title}.</b> {step.text}
                </p>
              ),
            }))}
          />
        </GlassStage>
        {/* @bodyshell-example-end */}
        <Caption>{texts.accordion.caption}</Caption>
      </Section>
      <Section title={texts.sections.tiles}>
        {/* @bodyshell-example glass-accordion-tiles */}
        <GlassStage className="flex h-[330px] items-center justify-center rounded-lg border">
          <Backdrop>
            <div className="absolute top-6 left-[8%] size-24 rounded-full bg-chart-4" />
            <div className="absolute right-[6%] bottom-10 h-20 w-36 rotate-12 rounded-2xl bg-chart-5" />
          </Backdrop>
          <GlassAccordionTiles
            defaultValue="0"
            items={texts.tiles.items.map((item, index) => ({
              value: String(index),
              title: item.title,
              content: <p>{item.text}</p>,
            }))}
          />
        </GlassStage>
        {/* @bodyshell-example-end */}
        <Caption>{texts.tiles.caption}</Caption>
      </Section>
      <Section title={texts.sections.toast}>
        <ToastDemo />
      </Section>
      <Section title={texts.sections.sweep}>
        <SweepDemo />
      </Section>
    </GlassConfig>
  );
}
