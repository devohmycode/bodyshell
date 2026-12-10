// A slider whose thumb is liquid glass: a small pill at rest that opens into a wide lens while held and
// stretches as it moves. Drag it, click the track to jump, or use the arrow keys (a native range input).
// Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, RangeSlider.tsx).
import { cn } from "cn";
import {
  createEffect,
  createSignal,
  createUniqueId,
  type JSX,
  onCleanup,
  onMount,
  untrack,
} from "solid-js";

import { useGlassStage } from "./glass-stage.tsx";
import type { Prim } from "./lib/glass/lens.ts";
import { clamp, LIGHT, lerp, light, reduced, spring, step, stepLight } from "./lib/glass/motion.ts";
import { listen } from "./lib/glass/press.ts";
import { ask, type Part, type Rect, type Stage, TRACK_COLOR } from "./lib/glass/stage.ts";

/** The kit's design unit at this size: the track is 32 units tall in the kit, 12 px here. */
const U = 12 / 32;

class SliderPart implements Part {
  readonly stage: Stage;
  readonly track: HTMLElement;
  readonly input: HTMLInputElement;
  color = "var(--primary)";
  min = 0;
  max = 100;
  stepSize = 1;
  onValue: (value: number) => void = () => {};
  target = 0;
  private readonly group: number;
  private readonly val = spring();
  private readonly press = spring();
  private stretch = 0;
  private readonly light = light();
  private lit = false;
  private key = false;
  private held = false;
  private pid: number | null = null;
  private startX = 0;
  private startFrac = 0;
  private moved = false;
  private pressVal = 0;
  private r: Rect = { x: 0, y: 0, w: 1, h: 1 };
  private readonly g = { cx: 0, cy: 0, hx: 1, hy: 1, r: 1 };
  private readonly off: () => void;

  constructor(stage: Stage, track: HTMLElement, input: HTMLInputElement, fraction: number) {
    this.stage = stage;
    this.track = track;
    this.input = input;
    this.target = fraction;
    this.val.v = fraction;
    this.group = stage.group();
    const t = listen(track);
    const i = listen(input);
    this.off = () => {
      t.off();
      i.off();
    };
    t.on("pointerdown", (e) => {
      if (e.button !== 0 || this.pid !== null || input.disabled) return;
      track.setPointerCapture(e.pointerId);
      const p = stage.toBox(e);
      this.pid = e.pointerId;
      this.held = true;
      this.moved = false;
      this.pressVal = this.target;
      this.startX = p[0];
      // On the glass the drag is relative; elsewhere on the track the value jumps there first.
      if (Math.abs(p[0] - this.g.cx) > this.g.hx + 8 * U)
        this.setFrac(this.snap((p[0] - this.r.x) / this.r.w));
      this.startFrac = this.target;
      this.lit = Math.abs(p[0] - this.g.cx) <= this.g.hx && Math.abs(p[1] - this.g.cy) <= this.g.hy;
      if (this.lit) this.light.liAt = [p[0] - this.g.cx, p[1] - this.g.cy];
      input.focus({ preventScroll: true });
      ask();
    });
    t.on("pointermove", (e) => {
      if (this.pid !== e.pointerId) return;
      const dx = stage.toBox(e)[0] - this.startX;
      if (Math.abs(dx) > 3) this.moved = true;
      this.setFrac(this.snap(this.startFrac + dx / this.r.w));
    });
    t.on("pointerup", (e) => {
      if (this.pid !== e.pointerId) return;
      this.pid = null;
      this.held = false;
      ask();
    });
    // A cancel before any move (a touch taken as a scroll) puts the value back.
    t.on("pointercancel", (e) => {
      if (this.pid !== e.pointerId) return;
      this.pid = null;
      this.held = false;
      if (!this.moved) this.setFrac(this.pressVal);
      ask();
    });
    // The keys move the value only (the input's own): the pill glides there and does not open.
    i.on("keydown", (e) => {
      if ((e.key === " " || e.key === "Enter") && !e.repeat) {
        this.key = true;
        this.light.liAt = [0, 0];
        ask();
      }
    });
    i.on("keyup", (e) => {
      if (e.key === " " || e.key === "Enter") {
        this.key = false;
        ask();
      }
    });
    i.on("blur", () => {
      this.key = false;
      ask();
    });
  }

  dispose(): void {
    this.off();
  }

  private snap(fraction: number): number {
    const raw = this.min + clamp(fraction) * (this.max - this.min);
    return (
      (clamp(Math.round(raw / this.stepSize) * this.stepSize, this.min, this.max) - this.min) /
      (this.max - this.min)
    );
  }

  private setFrac(fraction: number): void {
    this.target = fraction;
    this.onValue(this.min + fraction * (this.max - this.min));
    this.stage.repaint = true;
    ask();
  }

  step(dt: number): boolean {
    let m = false;
    if (step(this.val, this.target, 30, 1, dt, 5e-4)) m = true;
    if (step(this.press, this.held ? 1 : 0, 16, 0.6, dt, 5e-4)) m = true;
    // Moving, the lens stretches along the track and thins across it.
    const goal = reduced() ? 0 : clamp(((this.val.vel * this.r.w) / U) * 9e-5, -0.04, 0.04);
    this.stretch += (goal - this.stretch) * Math.min(1, 18 * dt);
    if (Math.abs(this.stretch) < 1e-4 && goal === 0) this.stretch = 0;
    else m = true;
    if (stepLight(this.light, (this.held && this.lit) || this.key, dt)) m = true;
    if (m) this.stage.repaint = true;
    return m;
  }

  place(): void {
    this.r = this.stage.rectOf(this.track);
    const p = clamp(this.press.v, -0.12, 1.15);
    const pc = clamp(this.press.v);
    const g = this.g;
    const k = Math.abs(this.stretch);
    const hx = lerp(66, 122.5, p) * U;
    const hy = lerp(34, 60, p) * U;
    // At rest the pill stays inside the track; held, the lens may overhang its ends and sits a little behind the value.
    const inset = hx * (1 - 0.44 * pc);
    const length = this.r.w;
    g.cx = this.r.x + clamp(this.val.v * length - 22 * U * pc, inset, length - inset);
    g.cy = this.r.y + this.r.h / 2;
    g.hx = hx * (1 + k);
    g.hy = hy * (1 - 0.45 * k);
    g.r = Math.min(lerp(33, 59, p) * U, g.hy);
  }

  paint(context: CanvasRenderingContext2D): void {
    const th = 32 * U;
    const r = this.r;
    const y = r.y + r.h / 2 - th / 2;
    const pill = (width: number) => {
      context.beginPath();
      context.roundRect(r.x, y, Math.max(width, 0), th, th / 2);
    };
    context.fillStyle = this.stage.color(TRACK_COLOR).css;
    pill(r.w);
    context.fill();
    const end = this.val.v * r.w;
    if (end > 0) {
      context.fillStyle = this.stage.color(this.color).css;
      pill(Math.max(th, end));
      context.fill();
    }
  }

  shapes(list: Prim[]): void {
    const pc = clamp(this.press.v);
    const g = this.g;
    list.push(
      this.stage.prim(g, {
        group: this.group,
        r: g.r,
        bevel: lerp(28.56, 62, pc) * U,
        bend: lerp(6, 37, pc) * lerp(0.06, 1, pc) * U,
        mag: 0,
        disp: 0.12 * pc,
        frost: 0,
        tint: this.stage.tint(1.34 * (1 - pc)),
        shadow: pc * lerp(0.55, 1, pc),
        light: [
          g.cx + this.light.liAt[0],
          g.cy + this.light.liAt[1],
          clamp(LIGHT.size * 2 * Math.max(g.hx, g.hy), LIGHT.sizeMin, LIGHT.sizeMax),
          LIGHT.strength * Math.max(0, this.light.li.v),
        ],
      }),
    );
  }
}

interface GlassSliderProps {
  /** What the slider sets, shown over it. */
  readonly label: JSX.Element;
  /** The value, when the page holds it. */
  readonly value?: number | undefined;
  /** The value at first, when the slider holds it. */
  readonly defaultValue?: number | undefined;
  readonly onValueChange?: ((value: number) => void) | undefined;
  readonly min?: number | undefined;
  readonly max?: number | undefined;
  readonly step?: number | undefined;
  /** The filled part's colour: a theme token by default (`var(--primary)`). */
  readonly color?: string | undefined;
  /** An icon before the track. */
  readonly start?: JSX.Element;
  /** An icon after the track. */
  readonly end?: JSX.Element;
  readonly id?: string | undefined;
  readonly class?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly "aria-describedby"?: string | undefined;
}

function GlassSlider(props: GlassSliderProps) {
  const stage = useGlassStage();
  let track!: HTMLDivElement;
  let input!: HTMLInputElement;
  let part: SliderPart | null = null;
  const min = () => props.min ?? 0;
  const max = () => props.max ?? 100;
  const stepSize = () => props.step ?? 1;
  const color = () => props.color ?? "var(--primary)";
  const [own, setOwn] = createSignal(untrack(() => props.defaultValue ?? min()));
  const current = () => clamp(props.value ?? own(), min(), max());
  const fraction = () => (max() > min() ? (current() - min()) / (max() - min()) : 0);
  const generated = createUniqueId();
  const controlId = () => props.id ?? generated;

  const change = (next: number) => {
    const by = stepSize();
    const rounded = Math.round(next / by) * by;
    if (props.value === undefined) setOwn(rounded);
    props.onValueChange?.(rounded);
  };

  // The part is made once per stage; the value and the range follow below.
  onMount(() => {
    const made = new SliderPart(stage, track, input, fraction());
    made.onValue = change;
    part = made;
    const remove = stage.add(made);
    onCleanup(() => {
      remove();
      made.dispose();
      part = null;
    });
  });

  createEffect(() => {
    const look = {
      min: min(),
      max: max(),
      stepSize: stepSize(),
      color: color(),
      target: fraction(),
    };
    if (!part) return;
    Object.assign(part, look);
    stage.repaint = true;
    stage.mark();
  });

  return (
    <div
      data-slot="glass-slider"
      data-glass-skip=""
      class={cn("relative z-2 flex w-70 max-w-full flex-col gap-2", props.class)}
    >
      <div class="flex justify-between px-1 text-[13px] leading-tight font-medium text-foreground">
        <label for={controlId()}>{props.label}</label>
        <output for={controlId()} class="text-muted-foreground tabular-nums">
          {current()}
        </output>
      </div>
      <div class="flex items-center gap-4 text-muted-foreground [&>svg]:size-4 [&>svg]:shrink-0">
        {props.start}
        <div
          ref={track}
          class="relative h-[33.5px] flex-1 cursor-grab touch-pan-y rounded-full active:cursor-grabbing has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-4 has-[input:focus-visible]:outline-ring"
        >
          <input
            ref={input}
            id={controlId()}
            type="range"
            min={min()}
            max={max()}
            step={stepSize()}
            value={current()}
            disabled={props.disabled}
            aria-describedby={props["aria-describedby"]}
            onInput={(event) => change(Number(event.currentTarget.value))}
            class="pointer-events-none absolute inset-0 m-0 size-full opacity-0 in-data-[glass=css]:pointer-events-auto in-data-[glass=css]:opacity-100 in-data-[glass=wait]:pointer-events-auto in-data-[glass=wait]:opacity-100"
            style={{ "accent-color": color() }}
          />
        </div>
        {props.end}
      </div>
    </div>
  );
}

export { GlassSlider };
