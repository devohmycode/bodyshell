// A segmented control whose selection travels as a glass lens: at rest the lens is a flat highlight under
// the chosen option, it clears while it travels or is held and frosts back over where it lands. Drag it
// across, click an option or use the arrow keys. Values from the liquid-glass kit (glass-tabs, glass-lens).
import { cn } from "cn";
import {
  createEffect,
  createSignal,
  For,
  type JSX,
  onCleanup,
  onMount,
  splitProps,
  untrack,
} from "solid-js";

import { useGlassStage } from "./glass-stage.tsx";
import type { Prim } from "./lib/glass/lens.ts";
import {
  clamp,
  flash,
  GLOW,
  GLOW_BRIEF,
  LIGHT,
  lerp,
  light,
  reduced,
  SPR,
  spring,
  step,
  stepBriefFlash,
  stepLight,
  type Tune,
} from "./lib/glass/motion.ts";
import { listen } from "./lib/glass/press.ts";
import { ask, type Part, type Rect, type Stage } from "./lib/glass/stage.ts";

/** One option of the control. */
interface GlassTabsOption {
  readonly value: string;
  readonly label: string;
}

/** The lens on its stage, and the track and labels it bends painted under it. */
class TabsPart implements Part {
  readonly stage: Stage;
  readonly groupElement: HTMLElement;
  onPick: (index: number) => void = () => {};
  sel = 0;
  private readonly group: number;
  private readonly x = spring();
  private readonly y = spring();
  private readonly w = spring();
  private readonly h = spring();
  private readonly press = spring();
  private readonly light = light();
  private lit = false;
  private readonly fl = flash();
  private pid: number | null = null;
  private held = false;
  private dragging = false;
  private dragX = 0;
  private startX = 0;
  private downOpt = -1;
  private wasTravel = false;
  private hover = -1;
  private placed = false;
  private rects: Rect[] = [];
  private track: Rect = { x: 0, y: 0, w: 1, h: 1 };
  private font = "600 14px system-ui, sans-serif";
  private readonly g = { cx: 0, cy: 0, hx: 1, hy: 1 };
  private readonly off: () => void;
  private readonly offOptions: (() => void)[] = [];

  constructor(stage: Stage, groupElement: HTMLElement) {
    this.stage = stage;
    this.groupElement = groupElement;
    this.group = stage.group();
    const { on, off } = listen(groupElement);
    this.off = off;
    on("pointerdown", (e) => {
      const target = e.target instanceof Element ? e.target.closest("[role=radio]") : null;
      const i = this.options().indexOf(target as HTMLElement);
      if (e.button !== 0 || this.pid !== null || i < 0) return;
      groupElement.setPointerCapture(e.pointerId);
      const p = stage.toBox(e);
      const l = this.g;
      this.pid = e.pointerId;
      this.held = true;
      this.dragging = false;
      this.startX = p[0];
      this.dragX = p[0];
      this.downOpt = i;
      this.lit = Math.abs(p[0] - l.cx) <= l.hx && Math.abs(p[1] - l.cy) <= l.hy;
      if (this.lit) this.light.liAt = [p[0] - l.cx, p[1] - l.cy];
      ask();
    });
    on("pointermove", (e) => {
      if (this.pid !== e.pointerId) return;
      const p = stage.toBox(e);
      this.dragX = p[0];
      if (!this.dragging && Math.abs(p[0] - this.startX) >= 4) {
        this.dragging = true;
        this.lit = true;
        this.light.liAt = [0, 0];
      }
      ask();
    });
    on("pointerup", (e) => {
      if (this.pid !== e.pointerId) return;
      // A drag chooses the option the lens is nearest to; a click, the option pressed.
      const to = this.dragging ? this.nearest(this.x.v) : this.downOpt;
      this.pid = null;
      this.held = false;
      this.dragging = false;
      if (to !== this.sel) this.select(to, false);
      ask();
    });
    on("pointercancel", (e) => {
      if (this.pid !== e.pointerId) return;
      this.pid = null;
      this.held = false;
      this.dragging = false;
      ask();
    });
    // The keys: arrows choose the previous or next option, wrapping round, and the highlight jumps there.
    on("keydown", (e) => {
      const n = this.options().length;
      const by = (
        { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>
      )[e.key];
      if (!by || n === 0) return;
      e.preventDefault();
      const to = (this.sel + by + n) % n;
      this.select(to, true);
      this.options()[to]?.focus();
    });
    on("click", (e) => {
      // A click from the keyboard (Space or Enter on an option) jumps there.
      if (e.detail !== 0) return;
      const target = e.target instanceof Element ? e.target.closest("[role=radio]") : null;
      const i = this.options().indexOf(target as HTMLElement);
      if (i >= 0) this.select(i, true);
    });
    this.bindOptions();
  }

  /** Hovering an option from a mouse darkens its painted label. */
  bindOptions(): void {
    for (const off of this.offOptions) off();
    this.offOptions.length = 0;
    this.options().forEach((option, i) => {
      const { on, off } = listen(option);
      on("pointerenter", (e) => {
        if (e.pointerType !== "mouse") return;
        this.hover = i;
        this.stage.repaint = true;
        ask();
      });
      on("pointerleave", () => {
        if (this.hover !== i) return;
        this.hover = -1;
        this.stage.repaint = true;
        ask();
      });
      this.offOptions.push(off);
    });
  }

  dispose(): void {
    this.off();
    for (const off of this.offOptions) off();
    for (const option of this.options()) option.style.color = "";
  }

  private options(): HTMLElement[] {
    return Array.from(this.groupElement.querySelectorAll<HTMLElement>("[role=radio]"));
  }

  private nearest(x: number): number {
    let best = 0;
    let distance = Infinity;
    this.rects.forEach((r, i) => {
      const k = Math.abs(r.x + r.w / 2 - x);
      if (k < distance) {
        distance = k;
        best = i;
      }
    });
    return best;
  }

  /** Chooses an option (from the page when `fromPage`); with `jump` the lens is there at once. */
  select(i: number, jump: boolean, fromPage = false): void {
    if (i === this.sel && fromPage) return;
    this.sel = i;
    if (jump) this.snap();
    this.stage.repaint = true;
    if (!fromPage) this.onPick(i);
    ask();
  }

  private measure(): void {
    this.rects = this.options().map((option) => this.stage.rectOf(option));
    this.track = this.stage.rectOf(this.groupElement);
  }

  private snap(): void {
    this.measure();
    const r = this.rects[this.sel];
    if (!r) return;
    for (const [s, v] of [
      [this.x, r.x + r.w / 2],
      [this.y, r.y + r.h / 2],
      [this.w, r.w],
      [this.h, r.h],
    ] as const) {
      s.v = v;
      s.vel = 0;
    }
  }

  resize(): void {
    this.placed = false;
    const host = this.stage.host;
    if (host) this.font = `600 14px ${getComputedStyle(host).fontFamily}`;
  }

  step(dt: number): boolean {
    let m = false;
    this.measure();
    const rs = this.rects;
    const first = rs[0];
    const lastRect = rs[rs.length - 1];
    if (!first || !lastRect) return false;
    if (!this.placed) {
      this.snap();
      this.placed = true;
    }
    let tx: number;
    let ty: number;
    let tw: number;
    let th: number;
    let spr: Tune;
    if (this.dragging) {
      // Dragged, the lens follows the finger between the first and last options, and takes the shape of the nearest.
      tx = clamp(this.dragX, first.x + first.w / 2, lastRect.x + lastRect.w / 2);
      const r = rs[this.nearest(tx)] ?? first;
      ty = r.y + r.h / 2;
      tw = r.w;
      th = r.h;
      spr = SPR.drag;
    } else {
      const r = rs[this.sel] ?? first;
      tx = r.x + r.w / 2;
      ty = r.y + r.h / 2;
      tw = r.w;
      th = r.h;
      spr = SPR.slide;
    }
    for (const [s, v] of [
      [this.x, tx],
      [this.y, ty],
      [this.w, tw],
      [this.h, th],
    ] as const) {
      if (step(s, v, spr[0], spr[1], dt, 0.02)) m = true;
    }
    const travelling = !this.dragging && Math.abs(this.x.v - tx) > 0.06 * tw;
    if (step(this.press, this.held || travelling || this.dragging ? 1 : 0, ...SPR.press, dt, 5e-4))
      m = true;
    // Landing, it takes the soft light of a choice at its centre, briefly.
    if (this.wasTravel && !travelling && !this.held && !reduced()) {
      this.fl.level = GLOW.select;
      this.fl.hold = GLOW_BRIEF.hold;
      m = true;
    }
    this.wasTravel = travelling;
    if (stepLight(this.light, this.held && this.lit, dt)) m = true;
    if (stepBriefFlash(this.fl, dt)) m = true;
    if (m) this.stage.repaint = true;
    return m;
  }

  place(): void {
    const p = clamp(this.press.v, -0.12, 1.15);
    const pc = clamp(this.press.v);
    const g = this.g;
    g.cx = this.x.v;
    g.cy = this.y.v;
    g.hx = (this.w.v / 2) * (1 + 0.12 * p);
    g.hy = (this.h.v / 2) * (1 + 0.35 * p);
    // Over the frosted lens, the label it rests on in the text colour; it fades as the glass clears.
    const near = this.nearest(g.cx);
    const shown = `color-mix(in oklab, var(--foreground) ${((1 - pc) * 100).toFixed(1)}%, transparent)`;
    this.options().forEach((option, i) => {
      option.style.color = i === near ? shown : "";
    });
  }

  /** Under the lens: the track and every label, in the text colour where the lens is, so it bends them readable. */
  paint(context: CanvasRenderingContext2D): void {
    const t = this.track;
    const g = this.g;
    const text = this.stage.color("var(--foreground)");
    const dim = this.stage.color("var(--muted-foreground)").css;
    context.save();
    context.globalAlpha = 0.05;
    context.fillStyle = text.css;
    context.beginPath();
    context.roundRect(t.x, t.y, t.w, t.h, t.h / 2);
    context.fill();
    context.restore();
    context.font = this.font;
    context.textAlign = "center";
    context.textBaseline = "middle";
    const options = this.options();
    const label = (option: HTMLElement, r: Rect | undefined) => {
      if (r) context.fillText(option.textContent?.trim() ?? "", r.x + r.w / 2, r.y + r.h / 2 + 0.5);
    };
    options.forEach((option, i) => {
      context.fillStyle = i === this.hover ? text.css : dim;
      label(option, this.rects[i]);
    });
    context.save();
    context.beginPath();
    context.roundRect(g.cx - g.hx, g.cy - g.hy, g.hx * 2, g.hy * 2, g.hy);
    context.clip();
    context.fillStyle = text.css;
    options.forEach((option, i) => label(option, this.rects[i]));
    context.restore();
  }

  shapes(list: Prim[]): void {
    const pc = clamp(this.press.v);
    const g = this.g;
    const u = this.h.v / 80;
    const trackH = this.track.h;
    list.push(
      this.stage.prim(g, {
        group: this.group,
        r: Math.min(g.hx, g.hy),
        bevel: lerp(33.6, 55.8, pc) * u,
        bend: lerp(6, 37, pc) * 0.9 * lerp(0.06, 1, pc) * u,
        mag: 0.12 * pc,
        disp: 0.12 * pc,
        frost: 0,
        tint: this.stage.tint(1.34 * (1 - pc)),
        shadow: pc,
        light: [
          g.cx + this.light.liAt[0],
          g.cy + this.light.liAt[1],
          clamp(LIGHT.size * 2 * Math.max(g.hx, g.hy), LIGHT.sizeMin, LIGHT.sizeMax),
          LIGHT.strength * Math.max(0, this.light.li.v),
        ],
        flash: [
          g.cx,
          g.cy,
          trackH * (GLOW.selectReach + GLOW.selectSpread * clamp(this.fl.spread.v)),
          (this.fl.glow.v > 0.004 ? this.fl.glow.v : 0) * GLOW.amount,
        ],
      }),
    );
  }
}

type GlassTabsProps = Omit<JSX.HTMLAttributes<HTMLDivElement>, "role" | "onChange"> & {
  readonly options: readonly GlassTabsOption[];
  /** The chosen option's value, when the page holds it. */
  readonly value?: string | undefined;
  /** The option chosen at first, when the control holds it. */
  readonly defaultValue?: string | undefined;
  readonly onValueChange?: ((value: string) => void) | undefined;
  /** What the control is called for a screen reader. */
  readonly label: string;
};

function GlassTabs(props: GlassTabsProps) {
  const [local, others] = splitProps(props, [
    "options",
    "value",
    "defaultValue",
    "onValueChange",
    "label",
    "class",
  ]);
  const stage = useGlassStage();
  let group!: HTMLDivElement;
  let part: TabsPart | null = null;
  const [own, setOwn] = createSignal(
    untrack(() => local.defaultValue ?? local.options[0]?.value ?? ""),
  );
  const chosen = () => local.value ?? own();
  const index = () =>
    Math.max(
      0,
      local.options.findIndex((option) => option.value === chosen()),
    );

  // The part is made once per stage; the chosen option and the options follow below.
  onMount(() => {
    const made = new TabsPart(stage, group);
    made.sel = index();
    made.onPick = (i) => {
      const picked = local.options[i]?.value;
      if (picked === undefined) return;
      if (local.value === undefined) setOwn(picked);
      local.onValueChange?.(picked);
    };
    part = made;
    const remove = stage.add(made);
    onCleanup(() => {
      remove();
      made.dispose();
      part = null;
    });
  });

  createEffect(() => {
    const chosenIndex = index();
    part?.select(chosenIndex, false, true);
  });

  createEffect(() => {
    void local.options;
    part?.bindOptions();
  });

  return (
    <div
      {...others}
      ref={group}
      role="radiogroup"
      aria-label={local.label}
      data-slot="glass-tabs"
      data-glass-skip=""
      class={cn(
        "relative z-2 inline-flex touch-pan-y items-center gap-1 rounded-full p-1 in-data-[glass=css]:bg-foreground/5 in-data-[glass=wait]:bg-foreground/5",
        local.class,
      )}
    >
      <For each={local.options}>
        {(option, i) => (
          <button
            type="button"
            role="radio"
            aria-checked={i() === index()}
            tabIndex={i() === index() ? 0 : -1}
            class={cn(
              "h-10 cursor-pointer rounded-full border-0 bg-transparent px-4 text-sm leading-none font-semibold text-muted-foreground outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring in-data-[glass=ready]:text-transparent",
              i() === index() &&
                "in-data-[glass=css]:bg-background in-data-[glass=css]:text-foreground in-data-[glass=wait]:bg-background in-data-[glass=wait]:text-foreground",
            )}
          >
            {option.label}
          </button>
        )}
      </For>
    </div>
  );
}

export { GlassTabs, type GlassTabsOption };
