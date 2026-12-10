// An accordion of liquid glass tiles on a GlassStage: a block of tiles that part. One spring per tile
// (stiffness 300, damping 20) drives its panel's height, its margins and its corners: an open tile stands
// 10 px clear of its neighbours, rounded all round, and the neighbours round the corners facing it. Up to
// eight tiles. Values from the liquid-glass kit (glass-accordion.tsx, its tiles).

const KEYS = ["h", "mt", "mb", "rt", "rb"];
/**
 * @typedef {(typeof KEYS)[number]} Key
 */

/**
 * @typedef {object} Tile
 * @property {number} i
 * @property {HTMLElement} el
 * @property {HTMLButtonElement} q
 * @property {HTMLElement} panel
 * @property {boolean} open
 * @property {Record<Key, Spring>} s
 * @property {Light} light
 * @property {boolean} held
 * @property {ChoiceFlash} fl
 * @property {Geo | null} g
 * @property {number} group
 */

class TilesPart {
  stage;
  onChange = () => {};
  tiles;
  off;

  constructor(stage, root) {
    this.stage = stage;
    this.tiles = Array.from(root.querySelectorAll("[data-glass-tile]")).flatMap((el, i) => {
      const q = el.querySelector("button[aria-controls]");
      const panel = el.querySelector("[role=region]");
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
    for (const type of ["pointerup", "pointercancel", "pointerleave"]) {
      events.on(type, () => {
        for (const tile of this.tiles) tile.held = false;
        ask();
      });
    }
    this.off = events.off;
    this.settle();
  }

  dispose() {
    this.off();
    for (const tile of this.tiles) {
      tile.panel.style.height = "";
      tile.el.style.marginTop = tile.el.style.marginBottom = "";
    }
  }

  /** Opens the tile at `index` (closing the one open), or closes them all for -1. */
  select(index) {
    const tile = this.tiles[index];
    if (index < 0) {
      for (const other of this.tiles) if (other.open) this.mark(other, false);
      ask();
    } else if (tile && !tile.open) this.toggle(index, false);
  }

  current() {
    return this.tiles.findIndex((tile) => tile.open);
  }

  toggle(index, tell = true) {
    const tile = this.tiles[index];
    if (!tile) return;
    const open = !tile.open;
    for (const other of this.tiles) if (other !== tile && other.open) this.mark(other, false);
    this.mark(tile, open);
    if (open) landChoice(tile.fl);
    if (tell) this.onChange(open ? index : -1);
    ask();
  }

  mark(tile, open) {
    tile.open = open;
    tile.el.toggleAttribute("data-open", open);
    tile.q.setAttribute("aria-expanded", String(open));
    tile.panel.inert = !open;
  }

  targets(tile) {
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

  settle() {
    for (const tile of this.tiles) {
      const goal = this.targets(tile);
      for (const key of KEYS) Object.assign(tile.s[key], { v: goal[key], vel: 0 });
      this.apply(tile);
    }
  }

  apply(tile) {
    tile.panel.style.height = `${Math.max(0, tile.s.h.v).toFixed(2)}px`;
    tile.el.style.marginTop = `${tile.s.mt.v.toFixed(2)}px`;
    tile.el.style.marginBottom = `${(tile.s.mb.v + Math.min(0, tile.s.h.v)).toFixed(2)}px`;
    tile.el.toggleAttribute("data-seam", tile.i > 0 && tile.s.rt.v < 1);
  }

  step(dt) {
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

  place() {
    for (const tile of this.tiles) {
      const r = this.stage.rectOf(tile.el);
      tile.g = { cx: r.x + r.w / 2, cy: r.y + r.h / 2, hx: r.w / 2, hy: r.h / 2 };
    }
  }

  shapes(list) {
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

// Accordion tiles (`[data-slot=glass-accordion-tiles]`): option index, the open tile (-1: none). The tiles are
// read once, kept by their place; the tile a click opens goes back to Rust as its index (-1 once closed).
define("tiles", (stage, root, options, id) => {
  const part = new TilesPart(stage, root);
  part.onChange = (index) => tell(id, index);
  const apply = (o) => {
    const index = typeof o.index === "number" ? o.index : -1;
    if (part.current() !== index) part.select(index);
  };
  apply(options);
  const remove = stage.add(part);
  return {
    set: apply,
    dispose() {
      remove();
      part.dispose();
    },
  };
});
