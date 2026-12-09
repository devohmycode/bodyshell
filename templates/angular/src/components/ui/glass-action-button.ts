// A glass button that runs an action: its arrow floats apart as a droplet, melts back in while held or
// while the action runs, and splits off again once it is done. Its label changes letter by letter (idle,
// pending, done) and a screen reader hears each state. Values from the liquid-glass kit (see lib/glass).
//
// `<app-glass-action-button [labels]="…" [action]="deploy" />`: the action returns a promise, and the
// button stays pending until it settles.
import {
  afterNextRender,
  afterRenderEffect,
  Component,
  computed,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from "@angular/core";
import { cn } from "cn";

import { injectGlassStage } from "./glass-stage";
import { GlassSwap } from "./glass-swap";
import type { Geo, Prim } from "./lib/glass/lens";
import {
  clamp,
  DROPLET_GAP,
  drawElement,
  lerp,
  NOD_AT,
  PULSE,
  reduced,
  smooth,
  spinElement,
  SPR,
  spring,
  step,
} from "./lib/glass/motion";
import { bindPress, Press, type PressGeo } from "./lib/glass/press";
import { ask, type Part, type Stage } from "./lib/glass/stage";

type ActionState = "idle" | "pending" | "success";

interface DropGeo extends Geo {
  k: number;
}

/** The button's glass: a body whose right end pulls back while idle, and a droplet at its right cap. */
class ActionPart implements Part {
  readonly stage: Stage;
  readonly element: HTMLButtonElement;
  readonly pr = new Press();
  readonly group: number;
  state: ActionState = "idle";
  label: HTMLElement | null = null;
  drop: HTMLElement | null = null;
  private readonly t = spring(0);
  private closing = 0;
  private wasIdle: boolean | null = null;
  private nodDue = false;
  private bend = 0;
  private bendFrom = 0;
  private busyUntil = 0;
  private width = 1;
  private height = 48;
  private rest: [number, number] = [0, 0];
  private applied: [number, number] = [0, 0];
  private body: PressGeo | null = null;
  private dropGeo: DropGeo | null = null;
  private hit: Geo = { cx: 0, cy: 0, hx: 1, hy: 1 };
  private readonly unbind: () => void;

  constructor(stage: Stage, element: HTMLButtonElement) {
    this.stage = stage;
    this.element = element;
    this.group = stage.group();
    this.unbind = bindPress(element, this.pr, stage, { keys: true, geo: () => this.hit, can: () => this.state === "idle" });
  }

  dispose(): void {
    this.unbind();
    this.element.style.translate = "";
    this.element.style.scale = "";
  }

  setState(state: ActionState): void {
    if (state === this.state) return;
    this.state = state;
    if (state !== "idle") this.pr.hovered = false;
    this.busyUntil = performance.now() + 360;
    if (state === "success") {
      // The pulse: it swells as if hovered and pressed, and lights at its centre as if pressed there once.
      const entrance = 0.25 + 0.01 * ((this.element.dataset["done"] ?? "").length - 1);
      if (!reduced()) {
        this.pr.downFor = Math.max(entrance, 0.54) + 0.6;
        if (this.pr.hovered) {
          this.pr.gx.vel += 24;
          this.pr.gy.vel += 20;
        }
      }
      this.pr.start(0, 0, { light: false });
    }
    ask();
  }

  private nod(): void {
    if (reduced()) return;
    if (this.pr.hovered) {
      this.pr.gx.vel += 24;
      this.pr.gy.vel += 20;
    } else this.pr.hoverFor = PULSE;
  }

  step(dt: number): boolean {
    let moving = performance.now() < this.busyUntil;
    const width = this.element.offsetWidth || 1;
    this.height = this.element.offsetHeight || 48;
    if (Math.abs(width - this.width) > 0.01) {
      this.width = width;
      moving = true;
    }
    const rect = this.stage.rectOf(this.element);
    this.rest = [rect.x + rect.w / 2 - this.applied[0], rect.y + rect.h / 2 - this.applied[1]];
    const idle = this.state === "idle";
    if (this.pr.step(dt, width, this.height, this.rest[0], this.rest[1], this.stage.pull && idle)) moving = true;
    // Apart while idle and on screen; a press melts it in for as long as it is held.
    const apart = idle && this.stage.visible && !this.pr.pressed && !this.pr.key;
    if (idle !== this.wasIdle) {
      if (this.wasIdle !== null) {
        if (idle) this.nod();
        else this.nodDue = true;
      }
      this.wasIdle = idle;
    }
    const [omega, zeta] = apart ? SPR.dropOut : SPR.dropIn;
    if (step(this.t, apart ? 1 : 0, omega, zeta, dt, 5e-4)) moving = true;
    const closing = clamp(this.closing + (apart ? -1 : 1) * dt * 12);
    if (closing !== this.closing) {
      this.closing = closing;
      moving = true;
    }
    if (this.nodDue && (idle || this.t.v < NOD_AT)) {
      this.nodDue = false;
      this.nod();
      moving = true;
    }
    // The label and the droplet lean with the pulse (PULSE_BEND).
    const greeting = this.pr.downFor > 0;
    this.bend = clamp(this.bend + ((greeting ? 1 : 0) - this.bend) * Math.min(1, dt * (greeting ? 30 : 5)));
    if (!greeting && this.bend < 0.004) this.bend = 0;
    const hover = this.pr.hovered || this.pr.hoverFor > 0 || greeting ? 1 : 0;
    this.bendFrom = clamp(this.bendFrom + (hover - this.bendFrom) * Math.min(1, dt * (hover > this.bendFrom ? 4 : 12)));
    if (this.bend > 0) moving = true;
    return moving;
  }

  place(): void {
    const width = this.width;
    const height = this.height;
    const [cx, cy] = this.rest;
    const pr = this.pr;
    const g = pr.geo(width, height, cx, cy);
    const t = clamp(this.t.v, 0, 1.06);
    const { kp, sx, sy, grow } = g;
    const gx = pr.gx.v;
    const gy = pr.gy.v;
    // The body's right end pulls back by pull; the droplet stays at the right cap, as round as the body is tall.
    const pull = height * (1 + DROPLET_GAP) * t;
    const hy = ((height / 2) * kp + grow * gy) * sy;
    this.body = {
      ...g,
      cx: g.cx - (pull / 2) * kp * sx,
      hx: ((width / 2 - pull / 2) * kp + grow * gx) * sx,
      hy,
    };
    const dropX = ((width / 2 - height / 2) * kp + grow * lerp(gx - gy, 0.5 * gx, smooth(0, 0.15, t))) * sx;
    const bridge = 0.34 * height * smooth(0, 0.15, t) * (1 - smooth(0.8, 1, t));
    const dip = Math.hypot(hy, (pull * kp) / 2) - hy;
    this.dropGeo = t > 0.001 ? { cx: g.cx + dropX, cy: g.cy, hx: hy, hy, k: lerp(bridge, Math.min(bridge, 4 * dip), this.closing) } : null;
    this.hit = { cx: g.cx, cy: g.cy, hx: (width / 2) * kp * sx, hy: (height / 2) * kp * sy };
    this.applied = [pr.px.v, pr.py.v];
    this.element.style.translate = `${pr.px.v.toFixed(2)}px ${pr.py.v.toFixed(2)}px`;
    this.element.style.scale = `${(pr.scale.v * sx).toFixed(4)} ${(pr.scale.v * sy).toFixed(4)}`;
    const by = this.bend * 0.08;
    const lean = this.bend
      ? `${(1 + (by * (gx - this.bendFrom) * height) / Math.max(width, 1)).toFixed(4)} ${(1 + by * (gy - this.bendFrom)).toFixed(4)}`
      : "";
    if (this.label) this.label.style.scale = lean;
    if (this.drop) this.drop.style.scale = lean;
  }

  shapes(list: Prim[]): void {
    if (!this.body) return;
    list.push(this.stage.prim(this.body, { group: this.group, light: this.pr.lightVec(this.body), flash: this.pr.flashVec(this.body) }));
    if (this.dropGeo) list.push(this.stage.prim(this.dropGeo, { group: this.group, k: Math.max(this.dropGeo.k, 1e-3), r: this.dropGeo.hy }));
  }
}

/** What the button says in each state. */
interface GlassActionLabels {
  readonly idle: string;
  readonly pending: string;
  readonly success: string;
}

@Component({
  selector: "app-glass-action-button",
  imports: [GlassSwap],
  host: {
    "data-glass-skip": "",
    "[class]": "classes()",
  },
  template: `
    <button
      #button
      type="button"
      data-slot="glass-action-button"
      [attr.data-state]="state()"
      [attr.data-done]="labels().success"
      [attr.aria-busy]="state() === 'pending'"
      [attr.aria-disabled]="state() !== 'idle'"
      class="group/action relative inline-flex h-12 origin-center cursor-pointer touch-none items-center rounded-full border-0 bg-transparent pr-[42px] pl-6 text-[15px] leading-none font-semibold whitespace-nowrap text-foreground outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring in-data-[glass=css]:bg-background/60 in-data-[glass=css]:ring-1 in-data-[glass=css]:ring-foreground/10 in-data-[glass=wait]:bg-background/60 in-data-[glass=wait]:ring-1 in-data-[glass=wait]:ring-foreground/10"
      (click)="run()"
    >
      <span
        #label
        aria-hidden="true"
        class="inline-block overflow-hidden whitespace-nowrap transition-[width] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none"
      >
        <span #word class="inline-block">
          <app-glass-swap tempo="quick" [text]="text()" />
        </span>
      </span>
      <span
        aria-hidden="true"
        class="inline-block w-9 transition-[width] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] group-data-[state=pending]/action:w-0 group-data-[state=success]/action:w-0 motion-reduce:transition-none"
      ></span>
      <span
        #drop
        aria-hidden="true"
        class="absolute top-0 right-0 grid size-12 place-items-center transition-[translate] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] group-data-[state=pending]/action:-translate-x-[3px] group-data-[state=success]/action:-translate-x-[3px] motion-reduce:transition-none [&_svg]:size-[18px]"
      >
        <app-glass-swap tempo="quick" [swapKey]="state()">
          @switch (state()) {
            @case ("pending") {
              <svg
                #spinning
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.5"
                aria-hidden="true"
              >
                <path d="M21 12a9 9 0 1 1-6.22-8.56" />
              </svg>
            }
            @case ("success") {
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.5"
                aria-hidden="true"
              >
                <path #check d="M4.5 12.75l6 6 9-13.5" />
              </svg>
            }
            @default {
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                aria-hidden="true"
              >
                <path d="M4 12h14" />
                <path d="m11 5 7 7-7 7" />
              </svg>
            }
          }
        </app-glass-swap>
      </span>
      <span class="sr-only">{{ text() }}</span>
    </button>
    <span role="status" class="sr-only">{{ state() === "idle" ? "" : text() }}</span>
  `,
})
class GlassActionButton {
  /** What the button says while idle, while the action runs and once it is done. */
  readonly labels = input.required<GlassActionLabels>();
  /** The action; the button stays pending until the promise it returns settles, and says it is done if it resolves. */
  readonly action = input.required<() => Promise<unknown> | void>();
  readonly userClass = input("", { alias: "class" });

  protected readonly state = signal<ActionState>("idle");
  protected readonly text = computed(() => this.labels()[this.state()]);
  protected readonly classes = computed(() => cn("relative z-2 inline-flex", this.userClass()));

  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>("button");
  private readonly label = viewChild.required<ElementRef<HTMLElement>>("label");
  private readonly word = viewChild.required<ElementRef<HTMLElement>>("word");
  private readonly drop = viewChild.required<ElementRef<HTMLElement>>("drop");
  private readonly spinning = viewChild<ElementRef<SVGSVGElement>>("spinning");
  private readonly check = viewChild<ElementRef<SVGPathElement>>("check");

  constructor() {
    const stage = injectGlassStage();
    let part: ActionPart | null = null;
    let remove: (() => void) | null = null;
    afterNextRender(() => {
      part = new ActionPart(stage, this.button().nativeElement);
      part.label = this.label().nativeElement;
      part.drop = this.drop().nativeElement;
      remove = stage.add(part);
    });
    // The label's box follows the new word's width.
    afterRenderEffect(() => {
      const state = this.state();
      this.labels();
      this.label().nativeElement.style.width = `${this.word().nativeElement.offsetWidth}px`;
      part?.setState(state);
    });
    // The droplet's icon: the arc turns while pending, the check draws itself once done.
    afterRenderEffect((onCleanup) => {
      const state = this.state();
      const spinning = this.spinning()?.nativeElement;
      const check = this.check()?.nativeElement;
      if (state === "pending" && spinning) onCleanup(spinElement(spinning));
      if (state === "success" && check) drawElement(check);
    });
    effect((onCleanup) => {
      if (this.state() !== "success") return;
      const timer = window.setTimeout(() => this.state.set("idle"), 2400);
      onCleanup(() => clearTimeout(timer));
    });
    inject(DestroyRef).onDestroy(() => {
      remove?.();
      part?.dispose();
    });
  }

  protected run(): void {
    if (this.state() !== "idle") return;
    this.state.set("pending");
    Promise.resolve()
      .then(() => this.action()())
      .then(
        () => this.state.set("success"),
        () => this.state.set("idle"),
      );
  }
}

export { type GlassActionLabels, GlassActionButton };
