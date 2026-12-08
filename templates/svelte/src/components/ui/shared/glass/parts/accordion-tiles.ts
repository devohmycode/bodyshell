// An accordion of liquid glass tiles on a GlassStage: a block of tiles that part. One spring per tile
// (stiffness 300, damping 20) drives its panel's height, its margins and its corners: an open tile stands
// 10 px clear of its neighbours, rounded all round, and the neighbours round the corners facing it. Up to
// eight tiles. Values from the liquid-glass kit (glass-accordion.tsx, its tiles).
// GlassAccordionTiles.svelte puts this part on its stage and keeps it in step with its properties.

import { type Geo, PANE_LOOK, type Prim } from "../lens";
import {
  type ChoiceFlash,
  choiceFlash,
  choiceVec,
  landChoice,
  type Light,
  light,
  lightVec,
  type Spring,
  spring,
  step,
  stepChoice,
  stepLight,
} from "../motion";
import { listen } from "../press";
import { ask, type Part, type Stage } from "../stage";

const KEYS = ["h", "mt", "mb", "rt", "rb"] as const;
type Key = (typeof KEYS)[number];

interface Tile {
  readonly i: number;
  readonly el: HTMLElement;
  readonly q: HTMLButtonElement;
  readonly panel: HTMLElement;
  open: boolean;
  readonly s: Record<Key, Spring>;
  readonly light: Light;
  held: boolean;
  readonly fl: ChoiceFlash;
  g: Geo | null;
  readonly group: number;
}

export class TilesPart implements Part {
  readonly stage: Stage;
  onChange: (index: number) => void = () => {};
  private readonly tiles: Tile[];
  private readonly off: () => void;

  constructor(stage: Stage, root: HTMLElement) {
    this.stage = stage;
    this.tiles = Array.from(root.querySelectorAll<HTMLElement>("[data-glass-tile]")).flatMap((el, i) => {
      const q = el.querySelector<HTMLButtonElement>("button[aria-controls]");
      const panel = el.querySelector<HTMLElement>("[role=region]");
      if (!q || !panel) return [];
      const s = { h: spring(), mt: spring(), mb: spring(), rt: spring(), rb: spring() };
      return [
        {
          i,
          el,
          q,
          panel,
          open: el.hasAttribute("data-open"),
          s,
          light: light(),
          held: false,
          fl: choiceFlash(),
          g: null,
          group: stage.group(),
        },
      ];
    });
    const events = listen(root);
    events.on("click", (e) => {
      const q = e.target instanceof Element ? e.target.closest("button[aria-controls]") : null;
      const index = this.tiles.findIndex((tile) => tile.q === q);
      if (index >= 0) this.toggle(index);
    });
    events.on("pointerdown", (e) => {
      const el = e.target instanceof Element ? e.target.closest("[data-glass-tile]") : null;
      const tile = this.tiles.find((entry) => entry.el === el);
      if (e.button !== 0 || !tile?.g) return;
      const p = stage.toBox(e);
      tile.held = true;
      tile.light.liAt = [p[0] - tile.g.cx, p[1] - tile.g.cy];
      ask();
    });
    for (const type of ["pointerup", "pointercancel", "pointerleave"] as const) {
      events.on(type, () => {
        for (const tile of this.tiles) tile.held = false;
        ask();
      });
    }
    this.off = events.off;
    this.settle();
  }

  dispose(): void {
    this.off();
    for (const tile of this.tiles) {
      tile.panel.style.height = "";
      tile.el.style.marginTop = tile.el.style.marginBottom = "";
    }
  }

  /** Opens the tile at `index` (closing the one open), or closes them all for -1. */
  select(index: number): void {
    const tile = this.tiles[index];
    if (index < 0) {
      for (const other of this.tiles) if (other.open) this.mark(other, false);
      ask();
    } else if (tile && !tile.open) this.toggle(index, false);
  }

  current(): number {
    return this.tiles.findIndex((tile) => tile.open);
  }

  private toggle(index: number, tell = true): void {
    const tile = this.tiles[index];
    if (!tile) return;
    const open = !tile.open;
    for (const other of this.tiles) if (other !== tile && other.open) this.mark(other, false);
    this.mark(tile, open);
    if (open) landChoice(tile.fl);
    if (tell) this.onChange(open ? index : -1);
    ask();
  }

  private mark(tile: Tile, open: boolean): void {
    tile.open = open;
    tile.el.toggleAttribute("data-open", open);
    tile.q.setAttribute("aria-expanded", String(open));
    tile.panel.inert = !open;
  }

  private targets(tile: Tile): Record<Key, number> {
    const n = this.tiles.length;
    const up = this.tiles[tile.i - 1];
    const down = this.tiles[tile.i + 1];
    return {
      mt: tile.open ? 10 : tile.i === 0 || up?.open ? 0 : -1,
      mb: tile.open ? 10 : 0,
      rt: tile.open || tile.i === 0 || up?.open ? 18 : 0,
      rb: tile.open || tile.i === n - 1 || down?.open ? 18 : 0,
      h: tile.open ? tile.panel.scrollHeight : 0,
    };
  }

  private settle(): void {
    for (const tile of this.tiles) {
      const goal = this.targets(tile);
      for (const key of KEYS) Object.assign(tile.s[key], { v: goal[key], vel: 0 });
      this.apply(tile);
    }
  }

  private apply(tile: Tile): void {
    tile.panel.style.height = `${Math.max(0, tile.s.h.v).toFixed(2)}px`;
    tile.el.style.marginTop = `${tile.s.mt.v.toFixed(2)}px`;
    tile.el.style.marginBottom = `${(tile.s.mb.v + Math.min(0, tile.s.h.v)).toFixed(2)}px`;
    tile.el.toggleAttribute("data-seam", tile.i > 0 && tile.s.rt.v < 1);
  }

  step(dt: number): boolean {
    let m = false;
    const omega = Math.sqrt(300);
    const zeta = 20 / (2 * omega);
    for (const tile of this.tiles) {
      const goal = this.targets(tile);
      for (const key of KEYS) if (step(tile.s[key], goal[key], omega, zeta, dt, 0.05)) m = true;
      this.apply(tile);
      if (stepLight(tile.light, tile.held, dt)) m = true;
      if (stepChoice(tile.fl, dt)) m = true;
    }
    return m;
  }

  place(): void {
    for (const tile of this.tiles) {
      const r = this.stage.rectOf(tile.el);
      tile.g = { cx: r.x + r.w / 2, cy: r.y + r.h / 2, hx: r.w / 2, hy: r.h / 2 };
    }
  }

  shapes(list: Prim[]): void {
    const tint = this.stage.tint(0.6);
    for (const tile of this.tiles) {
      const g = tile.g;
      if (!g) continue;
      const rt = Math.max(0, tile.s.rt.v);
      const rb = Math.max(0, tile.s.rb.v);
      list.push(
        this.stage.prim(g, {
          group: tile.group,
          k: 1e-3,
          r: 18,
          corners: [rt, rt, rb, rb],
          ...PANE_LOOK,
          tint,
          light: lightVec(tile.light, g),
          flash: choiceVec(tile.fl, g, 46),
        }),
      );
    }
  }
}
