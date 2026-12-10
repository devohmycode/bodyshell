// A button of liquid glass on a GlassStage: it swells under the pointer, grows when pressed, follows a held
// pointer a little and swings back. It flashes where it was pressed and keeps a soft light there while
// held. Two glass buttons pulled together melt into one body, and a little of their light crosses over.
// A directive on a native `<button appGlassButton>`, which keeps its own keys and role.
import {
  afterNextRender,
  booleanAttribute,
  computed,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
} from "@angular/core";
import { cn } from "cn";

import { injectGlassStage } from "./glass-stage";
import type { Prim } from "./lib/glass/lens";
import { clamp, COHESION, smooth } from "./lib/glass/motion";
import { bindPress, Press } from "./lib/glass/press";
import type { Part, Stage } from "./lib/glass/stage";

/** One glass button on its stage: measures where the button lies, moves its springs, draws its glass. */
class ButtonPart implements Part {
  readonly stage: Stage;
  readonly element: HTMLButtonElement;
  readonly pr = new Press();
  readonly group: number;
  pull = true;
  /** How much of the stage's tint covers the glass, when not the stage's lens setting. */
  cover: number | undefined = undefined;
  width = 1;
  height = 1;
  private rest: [number, number] = [0, 0];
  private applied: [number, number] = [0, 0];
  /** How fast the button's place at rest moves (it is carried by what holds it), in pixels a second. */
  private drift: [number, number] = [0, 0];
  private stepped = 0;
  private readonly unbind: () => void;

  constructor(stage: Stage, element: HTMLButtonElement) {
    this.stage = stage;
    this.element = element;
    this.group = stage.group();
    this.unbind = bindPress(element, this.pr, stage, {
      keys: true,
      geo: () => this.pr.g,
      can: () => !element.disabled,
    });
  }

  dispose(): void {
    this.unbind();
    this.element.style.translate = "";
    this.element.style.scale = "";
  }

  /** The button's size and its centre at rest, in the stage's coordinates (what is applied taken off). */
  private measure(): void {
    this.width = this.element.offsetWidth || 1;
    this.height = this.element.offsetHeight || 1;
    const rect = this.stage.rectOf(this.element);
    this.rest = [rect.x + rect.w / 2 - this.applied[0], rect.y + rect.h / 2 - this.applied[1]];
  }

  step(dt: number): boolean {
    const [x, y] = this.rest;
    this.measure();
    // Carried along between two frames in a row, the glass stretches with the motion; a jump of the
    // layout, or the first frame after a still spell, is not a motion.
    const now = performance.now();
    const dx = this.rest[0] - x;
    const dy = this.rest[1] - y;
    this.drift = now - this.stepped < 50 && Math.hypot(dx, dy) < 48 ? [dx / dt, dy / dt] : [0, 0];
    this.stepped = now;
    return this.pr.step(dt, this.width, this.height, this.rest[0], this.rest[1], this.pull && this.stage.pull && !this.element.disabled);
  }

  place(): void {
    const pr = this.pr;
    const g = pr.geo(this.width, this.height, this.rest[0], this.rest[1], this.drift);
    this.applied = [g.cx - this.rest[0], g.cy - this.rest[1]];
    this.element.style.translate = `${this.applied[0].toFixed(2)}px ${this.applied[1].toFixed(2)}px`;
    this.element.style.scale = `${(pr.scale.v * g.sx).toFixed(4)} ${(pr.scale.v * g.sy).toFixed(4)}`;
  }

  shapes(list: Prim[]): void {
    const g = this.pr.g;
    // Melted into another glass button, a little of each one's light crosses the bridge.
    let k = clamp(COHESION.reach * this.height, COHESION.reachMin, COHESION.reachMax);
    let cross = 0;
    for (const other of this.stage.parts) {
      if (!(other instanceof ButtonPart) || other === this) continue;
      const o = other.pr.g;
      const reach = clamp(COHESION.reach * Math.min(this.height, other.height), COHESION.reachMin, COHESION.reachMax);
      const gap = Math.max(Math.abs(o.cx - g.cx) - o.hx - g.hx, Math.abs(o.cy - g.cy) - o.hy - g.hy);
      cross = Math.max(cross, COHESION.light * smooth(reach / 2, 0, gap));
      k = Math.min(k, reach);
    }
    const tint = this.cover === undefined ? {} : { tint: this.stage.tint(this.cover) };
    list.push(this.stage.prim(g, { group: this.group, k, ...tint, light: this.pr.lightVec(g), flash: this.pr.flashVec(g), cross }));
  }
}

@Directive({
  selector: "button[appGlassButton]",
  host: {
    "data-slot": "glass-button",
    "data-glass-skip": "",
    "[class]": "classes()",
  },
})
class GlassButton {
  /** Whether the glass follows a held pointer a little and swings back when let go (on by default). */
  readonly pull = input(true, { transform: booleanAttribute });
  /** How much of the stage's tint covers the glass, 0 to 1 (the stage's lens setting by default; 0.6 reads well over any backdrop). */
  readonly cover = input<number>();
  readonly userClass = input("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(
      "relative z-2 inline-flex h-14 min-w-14 origin-center cursor-grab touch-none items-center justify-center gap-2 rounded-full border-0 bg-transparent px-7 text-lg leading-none font-semibold whitespace-nowrap text-foreground outline-none select-none [text-shadow:0_1px_0_color-mix(in_oklab,var(--background)_45%,transparent)] will-change-transform active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-[6px] focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-6 [&_svg]:shrink-0",
      "in-data-[glass=wait]:bg-background/55 in-data-[glass=css]:border in-data-[glass=css]:border-background/70 in-data-[glass=css]:bg-background/30 in-data-[glass=css]:shadow-lg in-data-[glass=css]:backdrop-blur-[6px] in-data-[glass=css]:backdrop-saturate-150",
      this.userClass(),
    ),
  );

  constructor() {
    const element = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
    // A button in a form does not submit it unless it says `type="submit"`.
    if (!element.hasAttribute("type")) element.type = "button";
    const stage = injectGlassStage();
    let part: ButtonPart | null = null;
    let remove: (() => void) | null = null;
    afterNextRender(() => {
      part = new ButtonPart(stage, element);
      part.pull = this.pull();
      part.cover = this.cover();
      remove = stage.add(part);
    });
    effect(() => {
      const pull = this.pull();
      const cover = this.cover();
      if (part) {
        part.pull = pull;
        part.cover = cover;
      }
      stage.mark();
    });
    inject(DestroyRef).onDestroy(() => {
      remove?.();
      part?.dispose();
    });
  }
}

export { GlassButton };
