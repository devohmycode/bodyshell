// A switch whose knob is liquid glass: a pill at rest that swells into a clear lens while it crosses the
// track, then frosts back over where it lands. Tap it, drag it or flick it; Space and Enter toggle it.
// Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, Switch.tsx).
// GlassSwitch.svelte puts this part on its stage and keeps it in step with its properties.

import type { Prim } from "../lens";
import { clamp, LIGHT, lerp, light, spring, step, stepLight } from "../motion";
import { listen } from "../press";
import { ask, type Part, type Rect, type Stage, TRACK_COLOR } from "../stage";

/** The kit's design unit at this size: the switch is 60 units tall in the kit, 36 px here. */
const U = 36 / 60;

export class SwitchPart implements Part {
  readonly stage: Stage;
  readonly element: HTMLButtonElement;
  on = false;
  color = "hsl(var(--accent))";
  onToggle: (on: boolean) => void = () => {};
  private readonly group: number;
  private readonly pos = spring();
  private readonly press = spring();
  private readonly light = light();
  private lit = false;
  private key = false;
  private held = false;
  private pid: number | null = null;
  private startX = 0;
  private startPos = 0;
  private dragging = false;
  private dragPos = 0;
  private trail: [number, number][] = [];
  private skip = false;
  private r: Rect = { x: 0, y: 0, w: 1, h: 1 };
  private readonly g = { cx: 0, cy: 0, hx: 1, hy: 1 };
  private readonly off: () => void;

  constructor(stage: Stage, element: HTMLButtonElement, on: boolean) {
    this.stage = stage;
    this.element = element;
    this.on = on;
    this.pos.v = on ? 1 : 0;
    this.group = stage.group();
    const { on: listenTo, off } = listen(element);
    this.off = off;
    listenTo("pointerdown", (e) => {
      if (e.button !== 0 || this.pid !== null || element.disabled) return;
      element.setPointerCapture(e.pointerId);
      const p = stage.toBox(e);
      this.pid = e.pointerId;
      this.held = true;
      this.dragging = false;
      this.startX = p[0];
      this.startPos = this.pos.v;
      this.dragPos = this.pos.v;
      this.trail = [[performance.now(), p[0]]];
      this.lit = Math.abs(p[0] - this.g.cx) <= this.g.hx && Math.abs(p[1] - this.g.cy) <= this.g.hy;
      if (this.lit) this.light.liAt = [p[0] - this.g.cx, p[1] - this.g.cy];
      ask();
    });
    listenTo("pointermove", (e) => {
      if (this.pid !== e.pointerId) return;
      const p = stage.toBox(e);
      const dx = p[0] - this.startX;
      const now = performance.now();
      this.trail.push([now, p[0]]);
      while (this.trail.length > 2 && now - (this.trail[0]?.[0] ?? now) > 80) this.trail.shift();
      if (!this.dragging && Math.abs(dx) >= 3) this.dragging = true;
      if (this.dragging) this.dragPos = clamp(this.startPos + dx / (47 * U));
      ask();
    });
    const end = (e: PointerEvent, cancelled: boolean) => {
      if (this.pid !== e.pointerId) return;
      this.pid = null;
      this.held = false;
      if (!cancelled) {
        // A tap toggles; a flick goes its own way; otherwise the side the knob is on.
        this.skip = true;
        setTimeout(() => {
          this.skip = false;
        }, 0);
        if (!this.dragging) this.set(!this.on);
        else {
          const a = this.trail[0];
          const b = this.trail[this.trail.length - 1];
          const span = a && b ? b[0] - a[0] : 0;
          const v = a && b && span > 0 ? (b[1] - a[1]) / span : 0;
          this.set(span <= 160 && Math.abs(v) >= 0.11 ? v > 0 : this.dragPos > 0.5);
        }
      }
      this.dragging = false;
      ask();
    };
    listenTo("pointerup", (e) => end(e, false));
    listenTo("pointercancel", (e) => end(e, true));
    listenTo("click", () => {
      if (!this.skip && !element.disabled) this.set(!this.on);
    });
    listenTo("keydown", (e) => {
      if ((e.key === " " || e.key === "Enter") && !e.repeat) {
        this.key = true;
        this.light.liAt = [0, 0];
        ask();
      }
    });
    listenTo("keyup", (e) => {
      if (e.key === " " || e.key === "Enter") {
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

  set(on: boolean): void {
    this.on = on;
    this.stage.repaint = true;
    this.onToggle(on);
    ask();
  }

  step(dt: number): boolean {
    let m = false;
    const target = this.dragging ? this.dragPos : this.on ? 1 : 0;
    const [omega, zeta] = this.dragging ? [40, 1] : [15, 0.7];
    if (step(this.pos, target, omega, zeta, dt, 5e-4)) m = true;
    // The knob clears into a lens while it is held or travels, and frosts back over when it lands.
    const travelling = !this.dragging && Math.abs(this.pos.v - (this.on ? 1 : 0)) > 0.08;
    if (step(this.press, this.held || travelling ? 1 : 0, 16, 0.6, dt, 5e-4)) m = true;
    if (stepLight(this.light, (this.held && this.lit) || this.key, dt)) m = true;
    if (m) this.stage.repaint = true;
    return m;
  }

  place(): void {
    this.r = this.stage.rectOf(this.element);
    const p = clamp(this.press.v, -0.12, 1.15);
    const g = this.g;
    g.cx = this.r.x + (45 + 47 * this.pos.v) * U;
    g.cy = this.r.y + this.r.h / 2;
    g.hx = 40.5 * U * (1 + 0.55 * p);
    g.hy = 25.5 * U * (1 + 0.55 * p);
  }

  paint(context: CanvasRenderingContext2D): void {
    const r = this.r;
    const pill = () => {
      context.beginPath();
      context.roundRect(r.x, r.y, r.w, r.h, r.h / 2);
    };
    context.fillStyle = this.stage.color(TRACK_COLOR).css;
    pill();
    context.fill();
    context.save();
    context.globalAlpha = clamp(this.pos.v);
    context.fillStyle = this.stage.color(this.color).css;
    pill();
    context.fill();
    context.restore();
  }

  shapes(list: Prim[]): void {
    const c = clamp(this.press.v);
    const g = this.g;
    list.push(
      this.stage.prim(g, {
        group: this.group,
        r: Math.min(g.hx, g.hy) - 1,
        bevel: lerp(21.42, 40.84, c) * U,
        bend: lerp(3.95, 26, c) * lerp(0.06, 1, c) * U,
        mag: 0,
        disp: 0.12 * c,
        frost: 0,
        tint: this.stage.tint(1.34 * (1 - c)),
        shadow: c * lerp(0.55, 1, c),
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
