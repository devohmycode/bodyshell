// Slide to confirm: a glass thumb dragged to the end of its track runs an action, then the track draws in
// to the thumb while it runs and the thumb takes the accent colour once it is done. A flick past half way
// confirms too; let go early and it springs back. Values from the liquid-glass kit (see lib/glass).
//
// `<app-glass-slide-to-confirm [label]="…" [labels]="…" [action]="send" />`: the action returns a promise,
// and the slide stays pending until it settles.
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from "@angular/core";
import { cn } from "cn";

import { injectGlassStage } from "./glass-stage";
import { GlassSwap } from "./glass-swap";
import type { Prim } from "./lib/glass/lens";
import {
  clamp,
  flash,
  GLOW,
  GLOW_BRIEF,
  GLOW_SMALL,
  lerp,
  LIGHT,
  reduced,
  smooth,
  spinElement,
  SPR,
  spring,
  step,
  stepBriefFlash,
  TAU,
  type Tune,
} from "./lib/glass/motion";
import { listen } from "./lib/glass/press";
import { ask, type Part, type Stage } from "./lib/glass/stage";

type Phase = "idle" | "locked" | "pending" | "success" | "reset" | "home";

const CHEVRON = [9.5, 5.5, 16, 12, 9.5, 18.5];
const CHECK = [4.5, 12.75, 10.5, 18.75, 19.5, 5.25];

function pill(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number): void {
  context.beginPath();
  context.roundRect(x, y, Math.max(width, 0), height, height / 2);
}

interface SlideElements {
  readonly box: HTMLElement;
  readonly track: HTMLElement;
  readonly thumb: HTMLElement;
  readonly line: SVGPolylineElement;
  readonly spin: SVGPathElement;
  readonly status: HTMLElement;
}

/** The slide on its stage: the track, the fill and the label painted under the glass, and the thumb's glass. */
class SlidePart implements Part {
  readonly stage: Stage;
  readonly el: SlideElements;
  label = "";
  onConfirm: () => Promise<unknown> | void = () => {};
  onStatus: (phase: "idle" | "pending" | "success") => void = () => {};
  private readonly group: number;
  private readonly h = 96;
  private readonly d = 88;
  private readonly pad = 4;
  private W = 256;
  private travel = 160;
  private left = 0;
  private cy = 0;
  private font = "500 20px system-ui, sans-serif";
  private readonly x = spring();
  private readonly press = spring();
  private readonly collapse = spring();
  private readonly dissolve = spring();
  private readonly morph = spring();
  private readonly spin = spring();
  private readonly popX = spring();
  private readonly popY = spring();
  private readonly li = spring();
  private liAt: [number, number] = [0, 0];
  private readonly fl = flash();
  private phase: Phase = "idle";
  private pid: number | null = null;
  private goal = 0;
  private grab = 0;
  private hist: [number, number][] = [];
  private keyValue = 0;
  private glide = 0;
  private touched = false;
  private hint = 0;
  private landed = false;
  private shimmer = false;
  private valueNow = -1;
  private timers: number[] = [];
  private stopSpin: (() => void) | null = null;
  private readonly g = { cx: 0, cy: 0, hx: 1, hy: 1 };
  private readonly off: () => void;

  constructor(stage: Stage, el: SlideElements) {
    this.stage = stage;
    this.el = el;
    this.group = stage.group();
    const { on, off } = listen(el.track);
    this.off = off;
    on("pointerdown", (e) => {
      if (e.button !== 0 || this.phase !== "idle") return;
      const p = stage.toBox(e);
      const tx = this.g.cx;
      // Only the thumb is dragged, from within 10 px of it.
      if (Math.abs(p[0] - tx) > this.d / 2 + 10 || Math.abs(p[1] - this.cy) > this.d / 2 + 10) return;
      el.track.setPointerCapture(e.pointerId);
      this.pid = e.pointerId;
      this.touched = true;
      this.grab = p[0] - tx;
      this.goal = this.x.v;
      this.hist = [[performance.now(), this.x.v]];
      this.liAt = [p[0] - tx, p[1] - this.cy];
      ask();
    });
    on("pointermove", (e) => {
      if (this.pid !== e.pointerId) return;
      const p = stage.toBox(e);
      const g = p[0] - this.grab - (this.left + this.pad + this.d / 2);
      // Past the start it gives like a rubber band; reaching the end confirms, finger still down.
      this.goal = g < 0 ? (this.pad * g) / (this.d / 2 - g) : Math.min(g, this.travel);
      const now = performance.now();
      this.hist.push([now, this.goal]);
      while (this.hist.length > 2 && now - (this.hist[0]?.[0] ?? now) > 80) this.hist.shift();
      if (g >= this.travel) this.confirm();
      ask();
    });
    const end = (e: PointerEvent, cancelled: boolean) => {
      if (this.pid !== e.pointerId) return;
      this.pid = null;
      if (!cancelled && this.phase === "idle") {
        const way = this.x.v / this.travel;
        const a = this.hist[0];
        const b = this.hist[this.hist.length - 1];
        const speed = a && b && b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) : 0;
        // Most of the way, or a flick past half way, confirms; otherwise it springs home.
        if (way >= 0.9 || (way >= 0.5 && speed >= 0.6)) this.confirm();
      }
      this.keyValue = 0;
      ask();
    };
    on("pointerup", (e) => end(e, false));
    on("pointercancel", (e) => end(e, true));
    on("keydown", (e) => {
      if (this.phase !== "idle") return;
      const steps: Record<string, number> = { ArrowLeft: -0.1, ArrowDown: -0.1, ArrowRight: 0.1, ArrowUp: 0.1, PageDown: -0.25, PageUp: 0.25 };
      const by = steps[e.key];
      if (by !== undefined) {
        e.preventDefault();
        this.touched = true;
        this.keyValue = clamp(this.keyValue + by);
        if (this.keyValue >= 0.999) this.confirm();
        ask();
        return;
      }
      if (e.key === "Home") {
        e.preventDefault();
        this.keyValue = 0;
        ask();
        return;
      }
      if (e.key === "End") {
        e.preventDefault();
        this.keyValue = 1;
        this.confirm();
        ask();
        return;
      }
      // Holding Space or Enter glides the thumb to the end in 0.9 s; let go early and it springs back.
      if ((e.key === " " || e.key === "Enter") && !e.repeat) {
        e.preventDefault();
        this.touched = true;
        this.liAt = [0, 0];
        if (reduced()) this.confirm();
        else this.glide = 1e-6;
        ask();
      }
    });
    on("keyup", (e) => {
      if ((e.key === " " || e.key === "Enter") && this.phase === "idle") {
        this.glide = 0;
        ask();
      }
    });
    on("blur", () => {
      if (this.phase === "idle") {
        this.glide = 0;
        ask();
      }
    });
  }

  dispose(): void {
    this.off();
    for (const timer of this.timers) clearTimeout(timer);
    this.stopSpin?.();
  }

  private get dragging(): boolean {
    return this.pid !== null;
  }

  private later(ms: number, then: () => void): void {
    this.timers.push(window.setTimeout(then, ms));
  }

  resize(): void {
    const host = this.stage.host;
    if (host) this.font = `500 20px ${getComputedStyle(host).fontFamily}`;
  }

  private measure(): void {
    const rect = this.stage.rectOf(this.el.box);
    this.W = rect.w;
    this.travel = this.W - this.h;
    this.left = rect.x;
    this.cy = rect.y + rect.h / 2;
  }

  private confirm(): void {
    if (this.phase !== "idle") return;
    this.phase = "locked";
    this.pid = null;
    this.glide = 0;
    this.el.track.setAttribute("aria-disabled", "true");
    ask();
  }

  private status(phase: "idle" | "pending" | "success", text: string | null): void {
    if (text === null) this.el.track.removeAttribute("aria-valuetext");
    else this.el.track.setAttribute("aria-valuetext", text);
    this.onStatus(phase);
  }

  private run(): void {
    this.phase = "pending";
    this.el.track.setAttribute("aria-busy", "true");
    this.status("pending", this.el.track.dataset["pending"] ?? "");
    Promise.resolve()
      .then(() => this.onConfirm())
      .then(
        () => this.succeed(),
        () => this.reset(),
      );
  }

  private succeed(): void {
    this.phase = "success";
    this.el.track.setAttribute("aria-busy", "false");
    this.status("success", this.el.track.dataset["success"] ?? "");
    ask();
    this.later(2600, () => this.reset());
  }

  private reset(): void {
    this.phase = "reset";
    this.el.track.setAttribute("aria-busy", "false");
    this.morph.v = 0;
    this.morph.vel = 0;
    ask();
  }

  private idle(): void {
    this.phase = "idle";
    this.landed = false;
    this.keyValue = 0;
    this.el.track.setAttribute("aria-disabled", "false");
    this.status("idle", null);
  }

  step(dt: number): boolean {
    this.measure();
    let m = false;
    const d = this.d;
    const travel = this.travel;
    let goal: number;
    let spr: Tune;
    if (this.dragging) {
      goal = this.goal;
      spr = SPR.drag;
    } else if (this.phase === "idle" && this.glide > 0) {
      this.glide += dt;
      goal = Math.min(1, this.glide / 0.9) * travel;
      spr = SPR.drag;
      if (this.glide >= 0.9) this.confirm();
    } else if (this.phase === "locked" || this.phase === "pending" || this.phase === "success" || this.phase === "reset") {
      goal = travel;
      spr = SPR.slide;
    } else if (this.phase === "home") {
      goal = 0;
      spr = SPR.home;
    } else {
      goal = this.keyValue * travel;
      spr = SPR.slide;
    }
    if (step(this.x, goal, spr[0], spr[1], dt, 0.05)) m = true;
    const following = this.dragging || this.glide > 0;
    if (following) m = true;
    // The thumb clears while it follows or travels, and frosts over at rest.
    if (step(this.press, following || Math.abs(this.x.v - goal) > 0.06 * d ? 1 : 0, ...SPR.press, dt, 5e-4)) m = true;
    if (this.phase === "locked" && Math.abs(this.x.v - travel) < 0.06 * d) this.run();
    // The track draws in to the thumb while the action runs and after it, carrying the status.
    const drawn = this.phase === "pending" || this.phase === "success";
    if (step(this.collapse, drawn ? 1 : 0, ...SPR.draw, dt, 5e-4)) m = true;
    const c = this.collapse.v;
    const spinning = this.phase === "pending" && c > 0.6;
    if (step(this.spin, spinning ? 1 : 0, spinning ? 18 : 40, 1, dt, 0.002)) m = true;
    if (spinning && !this.stopSpin) this.stopSpin = spinElement(this.el.spin);
    else if (!spinning && this.spin.v < 0.002 && this.stopSpin) {
      this.stopSpin();
      this.stopSpin = null;
    }
    // Success: the glass takes the fill colour, the chevron turns into a check, the thumb pops and lights.
    const shown = this.phase === "success" && c > 0.99;
    if (shown && !this.landed) {
      this.landed = true;
      m = true;
      if (!reduced()) {
        this.popX.vel += 29;
        this.popY.vel += 18.7;
        this.fl.level = 1;
        this.fl.hold = GLOW_BRIEF.hold;
      }
    }
    const keep = this.phase === "reset" && c > 0.75;
    if (step(this.dissolve, shown ? 1 : keep ? this.dissolve.v : 0, 40, 1, dt, 0.002)) m = true;
    if (step(this.morph, shown ? 1 : 0, 20, 1, dt, 0.002)) m = true;
    if (this.phase === "reset" && c <= 0.09) this.phase = "home";
    if (this.phase === "home" && Math.abs(this.x.v) < 0.5 && Math.abs(this.x.vel) < 5) this.idle();
    if (step(this.popX, 0, ...SPR.hoverX, dt, 5e-4)) m = true;
    if (step(this.popY, 0, ...SPR.hoverY, dt, 5e-4)) m = true;
    const held = this.dragging;
    if (step(this.li, held ? 1 : 0, TAU / (held ? LIGHT.rise : LIGHT.fade), held ? 1 - LIGHT.riseBounce : 1, dt, 0.002)) m = true;
    if (stepBriefFlash(this.fl, dt)) m = true;
    // Untouched, it nudges itself every 4.2 s.
    if (this.phase === "idle" && !this.touched && !following && this.stage.visible && !reduced()) {
      this.hint += dt;
      if (this.hint >= 4.2) {
        this.hint = 0;
        this.x.vel = 8 * d;
        m = true;
      }
    }
    const fade = (1 - 0.7 * this.press.v) * (1 - smooth(0, 1 / 3, c));
    this.shimmer = this.phase === "idle" && fade >= 0.01 && this.stage.visible && !reduced();
    if (this.shimmer) m = true;
    if (m) this.stage.repaint = true;
    return m;
  }

  place(): void {
    const { d, pad, left, cy, travel, h } = this;
    const p = this.press.v;
    const xv = this.x.v;
    // Pushed past the start it squashes against the wall; moving fast it stretches.
    const squash = !this.dragging && xv < 0 ? Math.min(0.2, (1.15 * -xv) / d) : 0;
    const xs = Math.max(xv, -(pad + (d / 2) * squash));
    const speed = clamp(Math.abs(this.x.vel) / (22 * d));
    const scx = (1 + 0.2 * speed) * (1 - squash) * (1 + 0.12 * this.popX.v);
    const scy = (1 - 0.12 * speed) * (1 + 0.6 * squash) * (1 + 0.12 * this.popY.v);
    const size = (d / 2) * (1 + 0.12 * p);
    const g = this.g;
    g.cx = left + pad + d / 2 + xs;
    g.cy = cy;
    g.hx = size * scx;
    g.hy = size * scy;
    const c = this.collapse.v;
    const inset = c * travel;
    const { track, thumb, line, spin, status } = this.el;
    track.style.left = `${inset}px`;
    track.style.width = `${this.W - inset}px`;
    thumb.style.transform = `translate(${(g.cx - left - d / 2).toFixed(2)}px, ${((h - d) / 2).toFixed(2)}px) scale(${(scx * (1 + 0.12 * p)).toFixed(4)}, ${(scy * (1 + 0.12 * p)).toFixed(4)})`;
    const k = this.morph.v;
    line.setAttribute("points", CHEVRON.map((v, i) => lerp(v, CHECK[i] ?? v, k).toFixed(2)).join(" "));
    line.style.opacity = (1 - this.spin.v).toFixed(3);
    spin.style.opacity = this.spin.v.toFixed(3);
    thumb.dataset["lit"] = p > 0.5 || this.dissolve.v > 0.5 ? "true" : "false";
    status.style.right = `${this.W - inset + 12}px`;
    status.style.opacity = smooth(0.5, 1, c).toFixed(3);
    const now = Math.round(clamp(xv / travel) * 100);
    if (now !== this.valueNow) {
      this.valueNow = now;
      track.setAttribute("aria-valuenow", String(now));
    }
  }

  /** What the thumb bends: the track, the fill behind the thumb and the label, painted over the picture. */
  paint(context: CanvasRenderingContext2D): void {
    const { h, d, pad, left, W, travel, cy } = this;
    const c = this.collapse.v;
    const u = this.dissolve.v;
    const p = this.press.v;
    const x0 = left + c * travel;
    const x1 = left + W;
    const top = cy - h / 2;
    const ink = this.stage.color("var(--foreground)");
    const accent = this.stage.color("var(--primary)");
    context.save();
    context.globalAlpha = 0.06 * (1 - u);
    context.fillStyle = ink.css;
    pill(context, x0, top, x1 - x0, h);
    context.fill();
    context.restore();
    const tx = this.g.cx;
    const out = tx - (left + pad + d / 2);
    const show = lerp(p, 1, clamp(out / 6));
    const fx1 = Math.min(x1, tx + d / 2 + pad);
    const filled = fx1 > x0 + 1 && show > 0.001;
    if (filled) {
      context.save();
      context.globalAlpha = show;
      context.fillStyle = accent.css;
      pill(context, x0, top, fx1 - x0, h);
      context.fill();
      context.restore();
    }
    const fade = (1 - 0.7 * p) * (1 - smooth(0, 1 / 3, c));
    if (fade <= 0.004) return;
    const lx = left + h + (W - h) / 2 + 12 * p;
    context.save();
    context.font = this.font;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.globalAlpha = fade;
    context.fillStyle = this.stage.color("var(--muted-foreground)").css;
    context.fillText(this.label, lx, cy);
    if (this.shimmer) {
      // A lit band crosses the label every 2 s.
      const tw = context.measureText(this.label).width;
      const band = 2 * this.label.length;
      const at = lx - tw * 0.75 + ((performance.now() % 2000) / 2000) * tw * 1.5;
      const gradient = context.createLinearGradient(at - band, 0, at + band, 0);
      const [r, g, b] = ink.rgb.map((v) => Math.round(v * 255));
      gradient.addColorStop(0, `rgba(${r},${g},${b},0)`);
      gradient.addColorStop(0.5, `rgba(${r},${g},${b},1)`);
      gradient.addColorStop(1, `rgba(${r},${g},${b},0)`);
      context.fillStyle = gradient;
      context.fillText(this.label, lx, cy);
    }
    if (filled) {
      pill(context, x0, top, fx1 - x0, h);
      context.clip();
      context.globalAlpha = fade * show;
      context.fillStyle = this.stage.color("var(--primary-foreground)").css;
      context.fillText(this.label, lx, cy);
    }
    context.restore();
  }

  shapes(list: Prim[]): void {
    const p = this.press.v;
    const u = this.dissolve.v;
    const d = this.d;
    const unit = d / 120;
    const g = this.g;
    const rest = this.stage.tint(0);
    const fill = this.stage.color("var(--primary)").rgb;
    list.push(
      this.stage.prim(g, {
        group: this.group,
        // Frosted at rest, clear while it moves, the accent colour once it has confirmed.
        tint: [lerp(rest[0], fill[0], u), lerp(rest[1], fill[1], u), lerp(rest[2], fill[2], u), Math.max(1.34 * (1 - p), 1.34 * u)],
        frost: 3 * (1 - p) * (1 - u),
        bend: lerp(6, 37, p) * 0.9 * lerp(0.06, 1, p) * unit,
        bevel: lerp(33.6, 55.8, p) * unit,
        mag: 0.12 * p,
        disp: 0.24 * p,
        light: [g.cx + this.liAt[0], g.cy + this.liAt[1], clamp(LIGHT.size * d, LIGHT.sizeMin, LIGHT.sizeMax), LIGHT.strength * Math.max(0, this.li.v)],
        flash: [g.cx, g.cy, d * (GLOW_SMALL.reach + GLOW_SMALL.spread * clamp(this.fl.spread.v)), (this.fl.glow.v > 0.004 ? this.fl.glow.v : 0) * GLOW.amount],
        halo: 0.35,
      }),
    );
  }
}

/** What the slide says while the action runs, and once it is done. */
interface GlassSlideLabels {
  readonly pending: string;
  readonly success: string;
}

@Component({
  selector: "app-glass-slide-to-confirm",
  imports: [GlassSwap],
  host: {
    "data-slot": "glass-slide-to-confirm",
    "data-glass-skip": "",
    "[class]": "classes()",
  },
  template: `
    <div
      #track
      role="slider"
      tabindex="0"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow="0"
      [attr.aria-label]="label()"
      [attr.data-pending]="labels().pending"
      [attr.data-success]="labels().success"
      class="absolute top-0 left-0 h-24 w-full cursor-grab touch-pan-y rounded-full outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:cursor-grabbing in-data-[glass=css]:bg-foreground/6 in-data-[glass=wait]:bg-foreground/6"
    >
      <span
        aria-hidden="true"
        class="pointer-events-none invisible absolute top-1/2 right-0 left-24 -translate-y-1/2 text-center text-xl font-medium text-muted-foreground in-data-[glass=css]:visible in-data-[glass=wait]:visible"
        >{{ label() }}</span
      >
    </div>
    <div
      #thumb
      aria-hidden="true"
      class="pointer-events-none absolute top-0 left-0 grid size-22 origin-center place-items-center rounded-full text-foreground transition-colors duration-150 data-[lit=true]:text-primary-foreground in-data-[glass=css]:bg-background in-data-[glass=css]:shadow-md in-data-[glass=wait]:bg-background in-data-[glass=wait]:shadow-md [&_svg]:size-8"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.25"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <polyline #line points="9.5 5.5 16 12 9.5 18.5" />
        <path
          #spin
          d="M21 12a9 9 0 1 1-6.22-8.56"
          stroke-width="2.5"
          opacity="0"
          class="origin-[12px_12px] [transform-box:view-box]"
        />
      </svg>
    </div>
    <div
      #status
      aria-hidden="true"
      class="pointer-events-none absolute top-1/2 -translate-y-1/2 text-xl leading-6 font-medium whitespace-nowrap text-foreground opacity-0"
    >
      <app-glass-swap whole [swapKey]="phase()" [text]="said()" />
    </div>
    <span role="status" class="sr-only">{{ said() }}</span>
  `,
})
class GlassSlideToConfirm {
  /** What the track says, and the slider's name: "Slide to send". */
  readonly label = input.required<string>();
  /** What it says while the action runs, and once it is done. */
  readonly labels = input.required<GlassSlideLabels>();
  /** The action; the slide stays pending until the promise it returns settles, and says it is done if it resolves. */
  readonly action = input.required<() => Promise<unknown> | void>();
  readonly userClass = input("", { alias: "class" });

  protected readonly phase = signal<"idle" | "pending" | "success">("idle");
  protected readonly said = computed(() => {
    const phase = this.phase();
    return phase === "idle" ? "" : this.labels()[phase];
  });
  protected readonly classes = computed(() => cn("relative z-2 block h-24 w-64 max-w-full", this.userClass()));

  private readonly track = viewChild.required<ElementRef<HTMLElement>>("track");
  private readonly thumb = viewChild.required<ElementRef<HTMLElement>>("thumb");
  private readonly line = viewChild.required<ElementRef<SVGPolylineElement>>("line");
  private readonly spin = viewChild.required<ElementRef<SVGPathElement>>("spin");
  private readonly status = viewChild.required<ElementRef<HTMLElement>>("status");

  constructor() {
    const stage = injectGlassStage();
    const box = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let part: SlidePart | null = null;
    let remove: (() => void) | null = null;
    afterNextRender(() => {
      part = new SlidePart(stage, {
        box,
        track: this.track().nativeElement,
        thumb: this.thumb().nativeElement,
        line: this.line().nativeElement,
        spin: this.spin().nativeElement,
        status: this.status().nativeElement,
      });
      part.label = this.label();
      part.onConfirm = this.action();
      part.onStatus = (phase) => this.phase.set(phase);
      remove = stage.add(part);
    });
    effect(() => {
      const label = this.label();
      const action = this.action();
      if (!part) return;
      part.label = label;
      part.onConfirm = action;
      stage.repaint = true;
      stage.mark();
    });
    inject(DestroyRef).onDestroy(() => {
      remove?.();
      part?.dispose();
    });
  }
}

export { GlassSlideToConfirm, type GlassSlideLabels };
