// A card of frosted liquid glass that content sits on: it blurs, saturates and tints what lies behind it,
// and its rim pulls the picture towards the centre. It has no light of its own but where it is pressed.
// Values from the liquid-glass kit (glass-card.tsx).
import { cn } from "cn";
import { createEffect, type JSX, onCleanup, onMount, splitProps } from "solid-js";

import { useGlassStage } from "./glass-stage.tsx";
import type { Prim } from "./lib/glass/lens.ts";
import { cardBend, clamp, LIGHT, light, stepLight } from "./lib/glass/motion.ts";
import { listen } from "./lib/glass/press.ts";
import { ask, type Part, type Stage } from "./lib/glass/stage.ts";

class CardPart implements Part {
  readonly stage: Stage;
  readonly element: HTMLElement;
  radius = 28;
  private readonly group: number;
  private readonly light = light();
  private held = false;
  private readonly g = { cx: 0, cy: 0, hx: 0, hy: 0 };
  private readonly off: () => void;

  constructor(stage: Stage, element: HTMLElement) {
    this.stage = stage;
    this.element = element;
    this.group = stage.group();
    const { on, off } = listen(element);
    this.off = off;
    on("pointerdown", (e) => {
      if (e.button !== 0) return;
      const p = stage.toBox(e);
      this.held = true;
      this.light.liAt = [p[0] - this.g.cx, p[1] - this.g.cy];
      ask();
    });
    for (const type of ["pointerup", "pointercancel", "pointerleave"] as const) {
      on(type, () => {
        this.held = false;
        ask();
      });
    }
  }

  dispose(): void {
    this.off();
  }

  step(dt: number): boolean {
    return stepLight(this.light, this.held, dt);
  }

  place(): void {
    const r = this.stage.rectOf(this.element);
    const g = this.g;
    g.cx = r.x + r.w / 2;
    g.cy = r.y + r.h / 2;
    g.hx = r.w / 2;
    g.hy = r.h / 2;
  }

  shapes(list: Prim[]): void {
    const g = this.g;
    if (g.hx < 0.5) return;
    list.push(
      this.stage.prim(g, {
        group: this.group,
        k: 1e-3,
        r: this.radius,
        bevel: 12,
        bend: cardBend(),
        mag: 0,
        disp: 0,
        frost: 3,
        tint: this.stage.tint(0.85),
        sat: 1.5,
        shine: 0,
        shadow: 0,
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

type GlassCardProps = Omit<JSX.HTMLAttributes<HTMLDivElement>, "style"> & {
  /** The corner radius in pixels, for the card and its glass. */
  readonly radius?: number | undefined;
  readonly style?: JSX.CSSProperties | undefined;
};

function GlassCard(props: GlassCardProps) {
  const [local, others] = splitProps(props, ["class", "radius", "style"]);
  const stage = useGlassStage();
  let element!: HTMLDivElement;
  let part: CardPart | null = null;
  const radius = () => local.radius ?? 28;

  onMount(() => {
    const made = new CardPart(stage, element);
    part = made;
    const remove = stage.add(made);
    onCleanup(() => {
      remove();
      made.dispose();
      part = null;
    });
  });

  createEffect(() => {
    const corner = radius();
    if (part) part.radius = corner;
    stage.mark();
  });

  return (
    <div
      ref={element}
      data-slot="glass-card"
      data-glass-skip=""
      style={{ "border-radius": `${radius()}px`, ...local.style }}
      class={cn(
        "relative z-2 flex flex-col text-foreground shadow-[0_16.5px_36px_rgb(0_0_0/0.08),0_26.4px_55.9px_rgb(0_0_0/0.08)] select-none",
        "in-data-[glass=css]:bg-background/85 in-data-[glass=css]:backdrop-blur-[3px] in-data-[glass=css]:backdrop-saturate-150 in-data-[glass=wait]:bg-background/85 in-data-[glass=wait]:backdrop-blur-[3px] in-data-[glass=wait]:backdrop-saturate-150",
        local.class,
      )}
      {...others}
    />
  );
}

export { GlassCard };
