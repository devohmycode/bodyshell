// A slider whose thumb is liquid glass: a small pill at rest that opens into a wide lens while held and
// stretches as it moves. Drag it, click the track to jump, or use the arrow keys (a native range input).
// Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, RangeSlider.tsx).
//
// `<app-glass-slider [label]="…" [(value)]="brightness">`, with an icon before the track (`<svg start …>`)
// and after it (`<svg end …>`) if wanted. Without `value` bound, the slider holds its value itself.
import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  input,
  model,
  viewChild,
} from "@angular/core";
import { cn } from "cn";

import { injectGlassStage } from "./glass-stage";
import { uniqueId } from "./lib/id";
import type { Prim } from "./lib/glass/lens";
import { clamp, LIGHT, lerp, light, reduced, spring, step, stepLight } from "./lib/glass/motion";
import { listen } from "./lib/glass/press";
import { ask, type Part, type Rect, type Stage, TRACK_COLOR } from "./lib/glass/stage";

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
      if (Math.abs(p[0] - this.g.cx) > this.g.hx + 8 * U) this.setFrac(this.snap((p[0] - this.r.x) / this.r.w));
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
    return (clamp(Math.round(raw / this.stepSize) * this.stepSize, this.min, this.max) - this.min) / (this.max - this.min);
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

@Component({
  selector: "app-glass-slider",
  host: {
    "data-slot": "glass-slider",
    "data-glass-skip": "",
    "[class]": "classes()",
    // These belong to the range input inside, not to the element around it.
    "[attr.id]": "null",
    "[attr.aria-describedby]": "null",
  },
  template: `
    <div class="flex justify-between px-1 text-[13px] leading-tight font-medium text-foreground">
      <label [attr.for]="controlId()">{{ label() }}</label>
      <output [attr.for]="controlId()" class="text-muted-foreground tabular-nums">{{ current() }}</output>
    </div>
    <div class="flex items-center gap-4 text-muted-foreground [&>svg]:size-4 [&>svg]:shrink-0">
      <ng-content select="[start]" />
      <div
        #track
        class="relative h-[33.5px] flex-1 cursor-grab touch-pan-y rounded-full active:cursor-grabbing has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-4 has-[input:focus-visible]:outline-ring"
      >
        <input
          #range
          type="range"
          [id]="controlId()"
          [min]="min()"
          [max]="max()"
          [step]="step()"
          [value]="current()"
          [disabled]="disabled()"
          [attr.aria-describedby]="describedBy()"
          [style.accent-color]="color()"
          class="pointer-events-none absolute inset-0 m-0 size-full opacity-0 in-data-[glass=css]:pointer-events-auto in-data-[glass=css]:opacity-100 in-data-[glass=wait]:pointer-events-auto in-data-[glass=wait]:opacity-100"
          (input)="moved($event)"
        />
      </div>
      <ng-content select="[end]" />
    </div>
  `,
})
class GlassSlider {
  /** What the slider sets, shown over it. */
  readonly label = input.required<string>();
  /** The value: `[(value)]`, or `[value]` and `(valueChange)`; the minimum at first by default. */
  readonly value = model<number>();
  readonly min = input(0);
  readonly max = input(100);
  readonly step = input(1);
  /** The filled part's colour: a theme token by default (`var(--primary)`). */
  readonly color = input("var(--primary)");
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The range input's id; one is made up otherwise. */
  readonly id = input<string>();
  readonly describedBy = input<string>(undefined, { alias: "aria-describedby" });
  readonly userClass = input("", { alias: "class" });

  private readonly generated = uniqueId("glass-slider");
  protected readonly controlId = computed(() => this.id() ?? this.generated);
  protected readonly current = computed(() => clamp(this.value() ?? this.min(), this.min(), this.max()));
  private readonly fraction = computed(() => {
    const min = this.min();
    const max = this.max();
    return max > min ? (this.current() - min) / (max - min) : 0;
  });
  protected readonly classes = computed(() => cn("relative z-2 flex w-70 max-w-full flex-col gap-2", this.userClass()));
  private readonly track = viewChild.required<ElementRef<HTMLElement>>("track");
  private readonly range = viewChild.required<ElementRef<HTMLInputElement>>("range");

  constructor() {
    const stage = injectGlassStage();
    let part: SliderPart | null = null;
    let remove: (() => void) | null = null;
    afterNextRender(() => {
      part = new SliderPart(stage, this.track().nativeElement, this.range().nativeElement, this.fraction());
      Object.assign(part, { min: this.min(), max: this.max(), stepSize: this.step(), color: this.color() });
      part.onValue = (next) => this.change(next);
      remove = stage.add(part);
    });
    // The part is made once per stage; the value and the range follow here.
    effect(() => {
      const settings = { min: this.min(), max: this.max(), stepSize: this.step(), color: this.color(), target: this.fraction() };
      if (!part) return;
      Object.assign(part, settings);
      stage.repaint = true;
      stage.mark();
    });
    inject(DestroyRef).onDestroy(() => {
      remove?.();
      part?.dispose();
    });
  }

  private change(next: number): void {
    const step = this.step();
    this.value.set(Math.round(next / step) * step);
  }

  protected moved(event: Event): void {
    this.change(Number((event.target as HTMLInputElement).value));
  }
}

export { GlassSlider };
