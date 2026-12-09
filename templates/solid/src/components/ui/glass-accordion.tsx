// An accordion of liquid glass on a GlassStage: glass pills that each grow into a card, width and height
// together over 0.45 s, while the others make room. The label leaves at once, the content rises in 150 ms
// later, and the card takes the soft light of a choice as it opens. While one is open, glass buttons step to
// the card before or after it and close it (Escape closes it too). Up to five items; the close button sits
// at the stage's top right, so put the accordion straight in its GlassStage. Values from the liquid-glass kit
// (glass-accordion.tsx).
import { cn } from "cn";
import ChevronDownIcon from "lucide-solid/icons/chevron-down";
import ChevronUpIcon from "lucide-solid/icons/chevron-up";
import XIcon from "lucide-solid/icons/x";
import {
  createEffect,
  createMemo,
  createUniqueId,
  Index,
  type JSX,
  onCleanup,
  onMount,
  Show,
  untrack,
} from "solid-js";
import { Dynamic } from "solid-js/web";

import { useGlassStage } from "./glass-stage.tsx";
import { type Geo, PANE_LOOK, type Prim } from "./lib/glass/lens.ts";
import {
  bezier,
  type ChoiceFlash,
  choiceFlash,
  choiceVec,
  clamp,
  landChoice,
  lerp,
  type Light,
  light,
  lightVec,
  reduced,
  stepChoice,
  stepLight,
} from "./lib/glass/motion.ts";
import { bindPress, listen, Press } from "./lib/glass/press.ts";
import { ask, type Part, type Stage } from "./lib/glass/stage.ts";

const EASE = bezier(0.645, 0.045, 0.355, 1);
type Act = "prev" | "next" | "close";

interface Item {
  readonly el: HTMLElement;
  readonly pill: HTMLElement;
  readonly label: HTMLButtonElement;
  readonly panel: HTMLElement;
  open: boolean;
  tw: { t: number; from: [number, number]; to: [number, number]; d: number } | null;
  readonly light: Light;
  held: boolean;
  readonly fl: ChoiceFlash;
  g: (Geo & { h: number }) | null;
}

interface NavButton {
  readonly el: HTMLButtonElement;
  readonly act: Act;
  readonly pr: Press;
  rest: [number, number];
  readonly unbind: () => void;
}

class AccordionPart implements Part {
  readonly stage: Stage;
  readonly root: HTMLElement;
  onChange: (index: number) => void = () => {};
  private readonly items: Item[];
  private readonly buttons: NavButton[];
  private readonly groups: number[];
  private readonly off: () => void;

  constructor(stage: Stage, root: HTMLElement) {
    this.stage = stage;
    this.root = root;
    this.items = Array.from(root.querySelectorAll<HTMLElement>("[data-glass-item]")).flatMap(
      (el) => {
        const pill = el.querySelector<HTMLElement>("[data-glass-pill]");
        const label = el.querySelector<HTMLButtonElement>("[data-glass-label]");
        const panel = el.querySelector<HTMLElement>("[role=region]");
        if (!pill || !label || !panel) return [];
        return [
          {
            el,
            pill,
            label,
            panel,
            open: el.hasAttribute("data-open"),
            tw: null,
            light: light(),
            held: false,
            fl: choiceFlash(),
            g: null,
          },
        ];
      },
    );
    this.buttons = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-glass-act]")).map(
      (el) => {
        const pr = new Press();
        const act = (el.dataset["glassAct"] ?? "close") as Act;
        const unbind = bindPress(el, pr, stage, {
          keys: true,
          geo: () => pr.g,
          can: () => el.getAttribute("aria-disabled") !== "true",
        });
        return { el, act, pr, rest: [0, 0], unbind };
      },
    );
    this.groups = [...this.items, ...this.buttons].map(() => stage.group());
    const events = listen(root);
    events.on("pointerdown", (e) => {
      const pill = e.target instanceof Element ? e.target.closest("[data-glass-pill]") : null;
      const item = this.items.find((entry) => entry.pill === pill);
      if (e.button !== 0 || !item?.g) return;
      const p = stage.toBox(e);
      item.held = true;
      item.light.liAt = [p[0] - item.g.cx, p[1] - item.g.cy];
      ask();
    });
    for (const type of ["pointerup", "pointercancel", "pointerleave"] as const) {
      events.on(type, () => {
        for (const item of this.items) item.held = false;
        ask();
      });
    }
    events.on("click", (e) => {
      const target = e.target instanceof Element ? e.target : null;
      const label = target?.closest("[data-glass-label]");
      const index = this.items.findIndex((entry) => entry.label === label);
      if (index >= 0) this.toggle(index, true);
      const button = this.buttons.find((entry) => entry.el === target?.closest("[data-glass-act]"));
      if (button && !e.defaultPrevented && button.el.getAttribute("aria-disabled") !== "true")
        this.button(button.act);
    });
    events.on("keydown", (e) => {
      if (e.key === "Escape" && this.current() >= 0) {
        e.preventDefault();
        this.closeAll();
      }
    });
    this.off = () => {
      events.off();
      for (const button of this.buttons) button.unbind();
    };
    this.sync();
  }

  dispose(): void {
    this.off();
    for (const item of this.items) item.pill.style.width = item.pill.style.height = "";
    for (const button of this.buttons) button.el.style.scale = "";
  }

  current(): number {
    return this.items.findIndex((item) => item.open);
  }

  /** Opens the item at `index` (closing the one open), or closes them all for -1. */
  select(index: number): void {
    if (index < 0) this.closeAll(false);
    else this.toggle(index, false);
  }

  private button(act: Act): void {
    const current = this.current();
    if (act === "close") {
      this.closeAll();
      return;
    }
    const to = current + (act === "next" ? 1 : -1);
    if (current >= 0 && to >= 0 && to < this.items.length) this.toggle(to, false);
  }

  private closeAll(focus = true): void {
    const current = this.current();
    if (current < 0) return;
    this.set(current, false);
    if (focus) this.items[current]?.label.focus({ preventScroll: true });
    this.onChange(-1);
  }

  private toggle(index: number, fromLabel: boolean): void {
    const item = this.items[index];
    if (!item || item.open) return;
    const current = this.current();
    if (current >= 0) this.set(current, false);
    this.set(index, true);
    if (fromLabel) item.panel.focus({ preventScroll: true });
    this.onChange(index);
  }

  /** Width and height run together from the size it has to the size it is going to. */
  private set(index: number, open: boolean): void {
    const item = this.items[index];
    if (!item) return;
    const from = item.pill.getBoundingClientRect();
    item.open = open;
    item.el.toggleAttribute("data-open", open);
    item.label.setAttribute("aria-expanded", String(open));
    const cardW = this.cardWidth();
    item.panel.style.width = `${cardW}px`;
    const to: [number, number] = open
      ? [cardW, item.panel.scrollHeight]
      : [item.label.offsetWidth, 56];
    item.tw = { t: 0, from: [from.width, from.height], to, d: reduced() ? 0 : 0.45 };
    if (open) landChoice(item.fl);
    this.sync();
    ask();
  }

  /** A card's width: 400 px at most, room left for the buttons on either side. */
  private cardWidth(): number {
    return Math.max(160, Math.min(400, this.stage.width - 80 - 76));
  }

  /** An item open from the start, or on a stage that changed size, takes the card's width at once. */
  resize(): void {
    for (const item of this.items) {
      if (!item.open || item.tw) continue;
      const cardW = this.cardWidth();
      item.panel.style.width = item.pill.style.width = `${cardW}px`;
    }
  }

  private sync(): void {
    const current = this.current();
    this.root.toggleAttribute("data-on", current >= 0);
    for (const button of this.buttons) {
      const wrap = button.el.parentElement;
      if (wrap) wrap.inert = current < 0;
      const off =
        current < 0 ||
        (button.act === "prev" && current === 0) ||
        (button.act === "next" && current === this.items.length - 1);
      button.el.setAttribute("aria-disabled", String(off));
    }
  }

  step(dt: number): boolean {
    let m = false;
    for (const item of this.items) {
      const tw = item.tw;
      if (tw) {
        tw.t += dt;
        const k = tw.d ? EASE(clamp(tw.t / tw.d)) : 1;
        if (k >= 1) {
          item.pill.style.width = item.open ? `${tw.to[0]}px` : "";
          item.pill.style.height = "";
          item.tw = null;
        } else {
          item.pill.style.width = `${lerp(tw.from[0], tw.to[0], k).toFixed(2)}px`;
          item.pill.style.height = `${lerp(tw.from[1], tw.to[1], k).toFixed(2)}px`;
        }
        m = true;
      }
      if (stepLight(item.light, item.held, dt)) m = true;
      if (stepChoice(item.fl, dt)) m = true;
    }
    for (const button of this.buttons) {
      const r = this.stage.rectOf(button.el.parentElement ?? button.el);
      button.rest = [r.x + r.w / 2, r.y + r.h / 2];
      if (button.pr.step(dt, 36, 36, button.rest[0], button.rest[1], false)) m = true;
    }
    return m;
  }

  place(): void {
    for (const item of this.items) {
      const r = this.stage.rectOf(item.pill);
      item.g = { cx: r.x + r.w / 2, cy: r.y + r.h / 2, hx: r.w / 2, hy: r.h / 2, h: r.h };
    }
    for (const button of this.buttons) {
      const g = button.pr.geo(36, 36, button.rest[0], button.rest[1]);
      button.el.style.scale = `${(button.pr.scale.v * g.sx).toFixed(4)} ${(button.pr.scale.v * g.sy).toFixed(4)}`;
    }
  }

  shapes(list: Prim[]): void {
    const tint = this.stage.tint(0.6);
    this.items.forEach((item, i) => {
      const g = item.g;
      if (!g) return;
      list.push(
        this.stage.prim(g, {
          group: this.groups[i] ?? 0,
          k: 1e-3,
          r: Math.min(28, g.hy),
          ...PANE_LOOK,
          tint,
          light: lightVec(item.light, g),
          flash: choiceVec(item.fl, g, g.h),
        }),
      );
    });
    this.buttons.forEach((button, i) => {
      const alpha = Number(getComputedStyle(button.el.parentElement ?? button.el).opacity);
      if (alpha <= 0.002) return;
      const g = button.pr.g;
      list.push(
        this.stage.prim(g, {
          group: this.groups[this.items.length + i] ?? 0,
          k: 1e-3,
          tint,
          alpha,
          light: button.pr.lightVec(g),
          flash: button.pr.flashVec(g),
        }),
      );
    });
  }
}

/** One item of a GlassAccordion: the pill's label and icon, and the card it grows into. */
export interface GlassAccordionItem {
  readonly value: string;
  readonly label: JSX.Element;
  /** An icon before the label, such as one of lucide-solid's. */
  readonly icon?: ((props: { readonly "aria-hidden"?: "true" }) => JSX.Element) | undefined;
  readonly content: JSX.Element;
}

const BUTTON_WRAP =
  "inline-block scale-90 opacity-0 pointer-events-none transition-[opacity,scale] duration-150 ease-out in-data-on:pointer-events-auto in-data-on:scale-100 in-data-on:opacity-100 in-data-on:[transition:opacity_.25s,scale_.15s] motion-reduce:transition-none";
const BUTTON =
  "grid size-9 origin-center cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-default aria-disabled:opacity-35 in-data-[glass=css]:bg-background/60 in-data-[glass=wait]:bg-background/60 [&_svg]:size-5";

function GlassAccordion(props: {
  readonly items: readonly GlassAccordionItem[];
  /** The list's accessible name. */
  readonly label: string;
  /** The buttons' accessible names. */
  readonly labels: { readonly previous: string; readonly next: string; readonly close: string };
  /** The open item, or null; when the page holds it. */
  readonly value?: string | null | undefined;
  /** The item open at first. */
  readonly defaultValue?: string | undefined;
  readonly onValueChange?: ((value: string | null) => void) | undefined;
  readonly class?: string | undefined;
}) {
  const stage = useGlassStage();
  let root!: HTMLDivElement;
  let part: AccordionPart | null = null;
  const items = createMemo(() => props.items);
  const id = createUniqueId();

  // The items are read once, kept by their place; the open one follows `value` below.
  onMount(() => {
    const made = new AccordionPart(stage, root);
    made.onChange = (index) => props.onValueChange?.(items()[index]?.value ?? null);
    part = made;
    const remove = stage.add(made);
    onCleanup(() => {
      remove();
      made.dispose();
      part = null;
    });
  });

  createEffect(() => {
    const value = props.value;
    if (value === undefined) return;
    const index = items().findIndex((item) => item.value === value);
    if (part && part.current() !== index) part.select(index);
  });

  return (
    <div
      ref={root}
      data-slot="glass-accordion"
      data-glass-skip=""
      class={cn("flex max-w-full items-center gap-6", props.class)}
    >
      <div class="flex flex-col gap-5">
        <span class={cn(BUTTON_WRAP, "relative z-2")}>
          <button
            type="button"
            data-glass-act="prev"
            aria-label={props.labels.previous}
            class={BUTTON}
          >
            <ChevronUpIcon aria-hidden="true" strokeWidth={2.5} />
          </button>
        </span>
        <span class={cn(BUTTON_WRAP, "relative z-2")}>
          <button type="button" data-glass-act="next" aria-label={props.labels.next} class={BUTTON}>
            <ChevronDownIcon aria-hidden="true" strokeWidth={2.5} />
          </button>
        </span>
      </div>
      <ul aria-label={props.label} class="m-0 flex list-none flex-col items-start gap-3 p-0">
        <Index each={items()}>
          {(item, index) => {
            // Open at first or not; the part opens and closes it from then on.
            const open = untrack(() => item().value === (props.value ?? props.defaultValue));
            return (
              <li data-glass-item="" data-open={open ? "" : undefined} class="group/item">
                <div
                  data-glass-pill=""
                  class="relative z-2 overflow-hidden rounded-[28px] text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.05)] in-data-[glass=css]:bg-background/60 in-data-[glass=wait]:bg-background/60"
                >
                  <button
                    type="button"
                    data-glass-label=""
                    aria-expanded={open}
                    aria-controls={`${id}-${index}`}
                    class="flex h-14 origin-left cursor-pointer items-center gap-3 border-0 bg-transparent pr-8 pl-3.5 text-base font-medium whitespace-nowrap text-inherit outline-none [transition:opacity_.3s_cubic-bezier(0,0,.2,1)_.2s,scale_.3s_cubic-bezier(0,0,.2,1)_.2s] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring group-data-open/item:pointer-events-none group-data-open/item:absolute group-data-open/item:scale-90 group-data-open/item:opacity-0 group-data-open/item:[transition:opacity_.15s,scale_.15s] motion-reduce:transition-none [&_svg]:size-7 [&_svg]:shrink-0"
                  >
                    <Show when={item().icon}>
                      {(icon) => <Dynamic component={icon()} aria-hidden="true" />}
                    </Show>
                    {item().label}
                  </button>
                  <div
                    id={`${id}-${index}`}
                    role="region"
                    tabIndex={-1}
                    class="invisible absolute top-0 left-0 box-border translate-y-4 p-7 text-base leading-normal opacity-0 outline-none [transition:opacity_.15s_ease-out,translate_.15s_ease-out,visibility_0s_.45s] group-data-open/item:visible group-data-open/item:relative group-data-open/item:translate-y-0 group-data-open/item:opacity-100 group-data-open/item:[transition:opacity_.4s_ease-out_.15s,translate_.4s_ease-out_.15s] motion-reduce:transition-none"
                  >
                    {item().content}
                  </div>
                </div>
              </li>
            );
          }}
        </Index>
      </ul>
      <span class={cn(BUTTON_WRAP, "absolute top-4 right-4 z-3")}>
        <button type="button" data-glass-act="close" aria-label={props.labels.close} class={BUTTON}>
          <XIcon aria-hidden="true" strokeWidth={2.5} />
        </button>
      </span>
    </div>
  );
}

export { GlassAccordion };
