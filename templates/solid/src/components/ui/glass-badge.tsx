// A small glass badge whose word flows through the lens, looping leftwards with a dot between each pass.
// It lies in what the stage shows (not over it): under its glass, the badge colour over the picture, then
// the word. Pointing at its parent speeds the word up. Values from the liquid-glass kit (glass-badge.tsx).
import { cn } from "cn";
import { createEffect, type JSX, onCleanup, onMount, splitProps } from "solid-js";

import { useGlassStage } from "./glass-stage.tsx";
import type { Prim } from "./lib/glass/lens.ts";
import { clamp, LIGHT, light, reduced, stepLight } from "./lib/glass/motion.ts";
import { listen } from "./lib/glass/press.ts";
import { ask, type Part, type Rect, type Stage } from "./lib/glass/stage.ts";

interface BadgeLook {
  text: string;
  color: string;
  ink: string;
  dot: string;
  tint: number;
  speed: number;
}

class BadgePart implements Part {
  readonly stage: Stage;
  readonly element: HTMLElement;
  look: BadgeLook = {
    text: "",
    color: "var(--primary)",
    ink: "var(--primary-foreground)",
    dot: "var(--primary-foreground)",
    tint: 0.82,
    speed: 0.4,
  };
  private readonly group: number;
  private offset = 0;
  private rate = 1;
  private hovered = false;
  private readonly light = light();
  private held = false;
  private font = "600 12px system-ui, sans-serif";
  private r: Rect = { x: 0, y: 0, w: 1, h: 1 };
  private readonly g = { cx: 0, cy: 0, hx: 1, hy: 1 };
  private readonly off: () => void;

  constructor(stage: Stage, element: HTMLElement) {
    this.stage = stage;
    this.element = element;
    this.group = stage.group();
    const parent = listen(element.parentElement ?? element);
    const host = listen(element.closest("[data-slot=glass-stage]") ?? element);
    this.off = () => {
      parent.off();
      host.off();
    };
    parent.on("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      this.hovered = true;
      ask();
    });
    parent.on("pointerleave", () => {
      this.hovered = false;
      ask();
    });
    // Any press inside the badge lights it there (the badge itself lies under the canvas).
    host.on("pointerdown", (e) => {
      const p = stage.toBox(e);
      if (Math.abs(p[0] - this.g.cx) > this.g.hx || Math.abs(p[1] - this.g.cy) > this.g.hy) return;
      this.held = true;
      this.light.liAt = [p[0] - this.g.cx, p[1] - this.g.cy];
      ask();
    });
    for (const type of ["pointerup", "pointercancel", "pointerleave"] as const) {
      host.on(type, () => {
        this.held = false;
        ask();
      });
    }
  }

  dispose(): void {
    this.off();
  }

  resize(): void {
    const host = this.stage.host;
    if (host) this.font = `600 12px ${getComputedStyle(host).fontFamily}`;
  }

  step(dt: number): boolean {
    let m = false;
    if (stepLight(this.light, this.held, dt)) m = true;
    if (!reduced() && this.stage.visible) {
      this.rate += ((this.hovered ? 3.5 : 1) - this.rate) * Math.min(1, dt * 1.6);
      this.offset += dt * this.look.speed * this.rate;
      m = true;
    }
    if (m) this.stage.repaint = true;
    return m;
  }

  place(): void {
    this.r = this.stage.rectOf(this.element);
    const g = this.g;
    g.cx = this.r.x + this.r.w / 2;
    g.cy = this.r.y + this.r.h / 2;
    g.hx = this.r.w / 2;
    g.hy = this.r.h / 2;
  }

  paint(context: CanvasRenderingContext2D): void {
    const r = this.r;
    const { text, tint, speed } = this.look;
    const ink = this.stage.color(this.look.ink).css;
    const dot = this.stage.color(this.look.dot).css;
    context.save();
    context.beginPath();
    context.roundRect(r.x, r.y, r.w, r.h, r.h / 2);
    context.clip();
    context.globalAlpha = tint;
    context.fillStyle = this.stage.color(this.look.color).css;
    context.fillRect(r.x, r.y, r.w, r.h);
    context.globalAlpha = 1;
    context.font = this.font;
    context.textBaseline = "middle";
    context.fillStyle = ink;
    const cy = r.y + r.h / 2 + 0.5;
    if (reduced() || speed === 0) {
      context.textAlign = "center";
      context.fillText(text, r.x + r.w / 2, cy);
      context.restore();
      return;
    }
    // One period: the word, then a 4 px dot centred in a 12 px gap.
    context.textAlign = "left";
    const tw = context.measureText(text).width + 12;
    for (let x = -(this.offset % 1) * tw - tw; x < r.w + tw; x += tw) {
      context.fillStyle = ink;
      context.fillText(text, r.x + x + 6, cy);
      context.fillStyle = dot;
      context.fillRect(r.x + x - 2, r.y + r.h / 2 - 1.5, 4, 4);
    }
    context.restore();
  }

  shapes(list: Prim[]): void {
    const g = this.g;
    const u = (g.hy * 2) / 80;
    list.push(
      this.stage.prim(g, {
        group: this.group,
        k: 1e-3,
        r: g.hy,
        bevel: 33.6 * u,
        bend: 19.8 * u,
        mag: 0.1,
        disp: 0.12,
        frost: 0,
        tint: this.stage.tint(0),
        shadow: 0.6,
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

type GlassBadgeProps = Omit<JSX.HTMLAttributes<HTMLSpanElement>, "children" | "color" | "style"> & {
  /** The word. */
  readonly text: string;
  /** The badge's colour: a theme token by default (`var(--primary)`). */
  readonly color?: string | undefined;
  /** The word's colour (`var(--primary-foreground)` by default). */
  readonly ink?: string | undefined;
  /** The dot's colour, the word's by default. */
  readonly dot?: string | undefined;
  /** How much of the badge colour covers the picture under the glass, 0 to 1. */
  readonly tint?: number | undefined;
  /** Words a second the word flows by; 0 holds it still. */
  readonly speed?: number | undefined;
  readonly style?: JSX.CSSProperties | undefined;
};

function GlassBadge(props: GlassBadgeProps) {
  const [local, others] = splitProps(props, [
    "text",
    "color",
    "ink",
    "dot",
    "tint",
    "speed",
    "class",
    "style",
  ]);
  const stage = useGlassStage();
  let element!: HTMLSpanElement;
  let part: BadgePart | null = null;
  const color = () => local.color ?? "var(--primary)";
  const ink = () => local.ink ?? "var(--primary-foreground)";

  onMount(() => {
    const made = new BadgePart(stage, element);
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
      text: local.text,
      color: color(),
      ink: ink(),
      dot: local.dot ?? ink(),
      tint: local.tint ?? 0.82,
      speed: local.speed ?? 0.4,
    };
    if (part) part.look = look;
    stage.repaint = true;
    stage.mark();
  });

  return (
    <span
      ref={element}
      data-slot="glass-badge"
      style={{ background: color(), color: ink(), ...local.style }}
      class={cn(
        "grid h-[22px] w-16 place-items-center overflow-hidden rounded-full text-xs font-semibold",
        local.class,
      )}
      {...others}
    >
      <span aria-hidden="true" class="in-data-[glass=ready]:invisible">
        {local.text}
      </span>
      <span class="sr-only">{local.text}</span>
    </span>
  );
}

export { GlassBadge };
