// A card of frosted liquid glass that content sits on: it blurs, saturates and tints what lies behind it,
// and its rim pulls the picture towards the centre. It has no light of its own but where it is pressed.
// Values from the liquid-glass kit (glass-card.tsx).
// GlassCard.svelte puts this part on its stage and keeps it in step with its properties.

import type { Prim } from "../lens";
import { cardBend, clamp, LIGHT, light, stepLight } from "../motion";
import { listen } from "../press";
import { ask, type Part, type Stage } from "../stage";

export class CardPart implements Part {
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
