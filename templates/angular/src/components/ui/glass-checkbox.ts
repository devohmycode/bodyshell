// A checkbox under a cap of clear glass: the cap swells while pressed and lights where it was pressed,
// and the check draws itself in from its short arm to its tip. Space toggles it, square or round.
// Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, Checkbox.tsx).
//
// `<app-glass-checkbox [label]="…" [(checked)]="on" />`: without `checked` bound, the checkbox holds its
// state itself, unchecked at first unless `checked` is set.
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
import { clamp, LIGHT, lerp, light, spring, step, stepLight } from "./lib/glass/motion";
import { listen } from "./lib/glass/press";
import { ask, type Part, type Rect, type Stage } from "./lib/glass/stage";

class CheckboxPart implements Part {
  readonly stage: Stage;
  readonly element: HTMLButtonElement;
  on = false;
  circle = false;
  color = "var(--primary)";
  onToggle: (on: boolean) => void = () => {};
  private readonly group: number;
  private readonly fill = spring();
  private readonly press = spring();
  private readonly light = light();
  private lit = false;
  private key = false;
  private held = false;
  private r: Rect = { x: 0, y: 0, w: 1, h: 1 };
  private readonly g = { cx: 0, cy: 0, hx: 1, hy: 1 };
  private readonly off: () => void;

  constructor(stage: Stage, element: HTMLButtonElement, on: boolean) {
    this.stage = stage;
    this.element = element;
    this.on = on;
    this.fill.v = on ? 1 : 0;
    this.group = stage.group();
    const { on: listenTo, off } = listen(element);
    this.off = off;
    listenTo("pointerdown", (e) => {
      if (e.button !== 0 || element.disabled) return;
      const p = stage.toBox(e);
      this.held = true;
      this.lit = Math.abs(p[0] - this.g.cx) <= this.g.hx && Math.abs(p[1] - this.g.cy) <= this.g.hy;
      if (this.lit) this.light.liAt = [p[0] - this.g.cx, p[1] - this.g.cy];
      ask();
    });
    for (const type of ["pointerup", "pointerleave", "pointercancel"] as const) {
      listenTo(type, () => {
        this.held = false;
        ask();
      });
    }
    listenTo("click", () => {
      if (element.disabled) return;
      this.on = !this.on;
      this.stage.repaint = true;
      this.onToggle(this.on);
      ask();
    });
    // A checkbox toggles with Space only; the key lights the cap at its centre.
    listenTo("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        return;
      }
      if (e.key === " " && !e.repeat) {
        this.key = true;
        this.light.liAt = [0, 0];
        ask();
      }
    });
    listenTo("keyup", (e) => {
      if (e.key === " ") {
        this.key = false;
        ask();
      }
    });
    listenTo("blur", () => {
      this.key = false;
      ask();
    });
  }

  dispose(): void {
    this.off();
  }

  step(dt: number): boolean {
    let m = false;
    if (step(this.fill, this.on ? 1 : 0, 18, 1, dt, 5e-4)) m = true;
    if (step(this.press, this.held ? 1 : 0, 16, 0.6, dt, 5e-4)) m = true;
    if (stepLight(this.light, (this.held && this.lit) || this.key, dt)) m = true;
    if (m) this.stage.repaint = true;
    return m;
  }

  place(): void {
    this.r = this.stage.rectOf(this.element);
    const p = clamp(this.press.v, -0.12, 1.15);
    const half = 0.6 * this.r.w * (1 + 0.18 * p);
    const g = this.g;
    g.cx = this.r.x + this.r.w / 2;
    g.cy = this.r.y + this.r.h / 2;
    g.hx = g.hy = half;
  }

  /** Under the cap: the well, the accent box and the check, which draws itself from its short arm to its tip. */
  paint(context: CanvasRenderingContext2D): void {
    const r = this.r;
    const B = r.w;
    const radius = this.circle ? B / 2 : 0.3 * B;
    const q = clamp(this.fill.v);
    const boxPath = () => {
      context.beginPath();
      context.roundRect(r.x, r.y, B, B, radius);
    };
    context.save();
    context.globalAlpha = 0.055;
    context.fillStyle = this.stage.color("var(--foreground)").css;
    boxPath();
    context.fill();
    context.restore();
    if (q <= 0) return;
    context.save();
    context.globalAlpha = q;
    context.fillStyle = this.stage.color(this.color).css;
    boxPath();
    context.fill();
    if (q > 0.02) {
      const cx = r.x + B / 2;
      const cy = r.y + B / 2;
      const p0 = [cx - 0.27 * B, cy + 0.02 * B] as const;
      const p1 = [cx - 0.08 * B, cy + 0.2 * B] as const;
      const p2 = [cx + 0.29 * B, cy - 0.2 * B] as const;
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      context.strokeStyle = this.stage.color("var(--primary-foreground)").css;
      context.lineWidth = 0.13 * B;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.setLineDash([L, L]);
      context.lineDashOffset = L * (1 - q);
      context.beginPath();
      context.moveTo(p0[0], p0[1]);
      context.lineTo(p1[0], p1[1]);
      context.lineTo(p2[0], p2[1]);
      context.stroke();
    }
    context.restore();
  }

  shapes(list: Prim[]): void {
    const c = clamp(this.press.v);
    const g = this.g;
    const u = this.r.w / 100;
    list.push(
      this.stage.prim(g, {
        group: this.group,
        r: this.circle ? g.hx : 0.6 * g.hx,
        bevel: lerp(50.4, 73.16, c) * u,
        bend: lerp(24, 43.66, c) * u,
        mag: 0,
        disp: 0.12,
        frost: 0,
        tint: this.stage.tint(0),
        shadow: lerp(0.55, 1, c),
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
  selector: "app-glass-checkbox",
  host: {
    "data-glass-skip": "",
    "[class]": "classes()",
    // These name the checkbox inside, not the element around it.
    "[attr.id]": "null",
    "[attr.aria-label]": "null",
  },
  template: `
    <button
      #control
      type="button"
      role="checkbox"
      data-slot="glass-checkbox"
      [id]="controlId()"
      [attr.aria-checked]="checked()"
      [attr.aria-label]="ariaLabel()"
      [disabled]="disabled()"
      [style.--glass-color]="color()"
      [class]="boxClasses()"
    ></button>
    @if (label() !== undefined) {
      <label
        [attr.for]="controlId()"
        class="cursor-pointer text-sm leading-tight font-medium text-foreground"
        >{{ label() }}</label
      >
    }
  `,
})
class GlassCheckbox {
  /** Whether it is checked: `[(checked)]`, or `[checked]` and `(checkedChange)`; unchecked at first by default. */
  readonly checked = model(false);
  /** The box's colour when checked: a theme token by default (`var(--primary)`). */
  readonly color = input("var(--primary)");
  readonly shape = input<"square" | "circle">("square");
  /** What it is for, shown beside it. */
  readonly label = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The checkbox's id; one is made up otherwise. */
  readonly id = input<string>();
  /** What a screen reader says for a checkbox that has no label beside it. */
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly userClass = input("", { alias: "class" });

  private readonly generated = uniqueId("glass-checkbox");
  protected readonly controlId = computed(() => this.id() ?? this.generated);
  protected readonly classes = computed(() => cn("relative z-2 flex items-center gap-3", this.userClass()));
  protected readonly boxClasses = computed(() =>
    cn(
      "size-7 shrink-0 cursor-pointer border-0 bg-transparent p-0 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 in-data-[glass=css]:bg-foreground/5 in-data-[glass=css]:aria-checked:bg-(--glass-color) in-data-[glass=wait]:bg-foreground/5 in-data-[glass=wait]:aria-checked:bg-(--glass-color)",
      this.shape() === "circle" ? "rounded-full" : "rounded-lg",
    ),
  );
  private readonly control = viewChild.required<ElementRef<HTMLButtonElement>>("control");

  constructor() {
    const stage = injectGlassStage();
    let part: CheckboxPart | null = null;
    let remove: (() => void) | null = null;
    afterNextRender(() => {
      part = new CheckboxPart(stage, this.control().nativeElement, this.checked());
      part.circle = this.shape() === "circle";
      part.color = this.color();
      part.onToggle = (next) => this.checked.set(next);
      remove = stage.add(part);
    });
    // The part is made once per stage; `checked`, `shape` and `color` follow here.
    effect(() => {
      const on = this.checked();
      const circle = this.shape() === "circle";
      const color = this.color();
      if (!part) return;
      part.on = on;
      part.circle = circle;
      part.color = color;
      stage.repaint = true;
      stage.mark();
    });
    inject(DestroyRef).onDestroy(() => {
      remove?.();
      part?.dispose();
    });
  }
}

export { GlassCheckbox };
