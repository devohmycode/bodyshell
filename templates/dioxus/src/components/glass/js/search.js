// A search field of liquid glass on a GlassStage. Left empty under the pointer or the focus for 2 s, it lets
// its layers out of its end as a chain of droplets (press one to search only there); typing melts them back
// and the field grows down into its results. Up and down move through the results, Enter opens one, Escape
// clears the text, then the layer. Values from the liquid-glass kit (glass-search.tsx, BUD in engine.ts).

/**
 * @typedef {object} Parts
 * @property {HTMLElement} root
 * @property {HTMLElement} host
 * @property {HTMLElement} row
 * @property {HTMLElement} body
 * @property {HTMLElement} drops
 * @property {HTMLInputElement} input
 */

class SearchPart {
  stage;
  el;
  /** What the field holds: no text, a layer chosen, results shown. */
  empty = true;
  layered = false;
  open = false;
  group;
  b = spring();
  clock = 0;
  closing = 1;
  hgt = spring(48);
  hover = false;
  focus = false;
  waitAt = 0;
  apart = false;
  light = light();
  held = false;
  fl = choiceFlash();
  flH = 44;
  n = 0;
  drops = [];
  g = null;
  dg = [];
  off;

  constructor(stage, el) {
    this.stage = stage;
    this.el = el;
    this.group = stage.group();
    const root = listen(el.root);
    root.on("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      this.hover = true;
      this.arm();
    });
    root.on("pointerleave", () => {
      this.hover = false;
      this.arm();
    });
    const input = listen(el.input);
    input.on("focus", () => {
      this.focus = true;
      this.arm();
    });
    input.on("blur", () => {
      this.focus = false;
      this.arm();
    });
    const host = listen(el.host);
    // A press on the glass lights it there; on a result or a chip, also the light of a choice.
    host.on("pointerdown", (e) => {
      if (e.button !== 0 || !this.g) return;
      const p = stage.toBox(e);
      this.held = true;
      this.light.liAt = [p[0] - this.g.cx, p[1] - this.g.cy];
      const target = e.target instanceof Element ? e.target : null;
      const pick = target?.closest("[role=option],[data-glass-chip]");
      if (pick) {
        this.flH = pick.offsetHeight;
        landChoice(this.fl, this.light.liAt[0], this.light.liAt[1]);
      }
      if (!target?.closest("input,button,[role=option]")) {
        e.preventDefault();
        el.input.focus();
      }
      ask();
    });
    for (const type of ["pointerup", "pointercancel", "pointerleave"]) {
      host.on(type, () => {
        this.held = false;
        ask();
      });
    }
    this.off = () => {
      root.off();
      input.off();
      host.off();
    };
  }

  dispose() {
    this.off();
    this.el.host.style.height = "";
  }

  /** As many droplets as the field has room for (two at least, four at most), each at its place. */
  resize() {
    const buttons = Array.from(this.el.drops.children);
    const room = Math.min(4, buttons.length, Math.floor((this.el.host.offsetWidth - 120) / 56));
    this.n = room >= 2 ? room : 0;
    this.drops = buttons.map((button, index) => ({ el: button, s: this.drops[index]?.s ?? spring() }));
    buttons.forEach((button, index) => {
      button.style.right = `${(this.n - 1 - index) * 56}px`;
      button.style.display = index < this.n ? "" : "none";
    });
    this.el.row.style.setProperty("--out", `${this.n * 56 + 8}px`);
    this.arm();
  }

  /** Bud out once the field has stayed empty under the pointer or the focus for 2 s; melt back as soon as that ends. */
  arm() {
    const want = (this.hover || this.focus) && this.empty && !this.layered && this.n >= 2;
    if (!want) {
      this.apart = false;
      this.waitAt = 0;
    } else if (!this.apart && !this.waitAt) this.waitAt = performance.now() + 2000;
    this.el.row.toggleAttribute("data-out", this.apart);
    ask();
  }

  step(dt) {
    let m = false;
    if (this.waitAt && performance.now() >= this.waitAt) {
      this.waitAt = 0;
      this.apart = true;
      this.el.row.toggleAttribute("data-out", true);
      m = true;
    }
    if (this.waitAt) m = true;
    // The body pulls back first, then the droplets come out one after the other; going back in is one quick motion.
    const [bo, bz] = this.apart ? [9, 0.6] : [31.46, 1];
    if (step(this.b, this.apart ? 1 : 0, bo, bz, dt, 5e-4)) m = true;
    this.clock = this.apart ? this.clock + dt : 0;
    this.drops.forEach((d, i) => {
      if (i >= this.n) return;
      const out = this.apart && this.clock >= (i ? 0.117 + 0.05 + (i - 1) * 0.02 : 0.117);
      const [o, z] = out ? [10.8, 0.75] : [31.46, 1];
      if (step(d.s, out ? 1 : 0, o, z, dt, 5e-4) || (this.apart && !out)) m = true;
      d.el.tabIndex = d.s.v > 0.5 ? 0 : -1;
      d.el.setAttribute("aria-hidden", String(d.s.v <= 0.5));
    });
    const closing = clamp(this.closing + (this.apart ? -1 : 1) * dt * 12);
    if (closing !== this.closing) {
      this.closing = closing;
      m = true;
    }
    // The field grows down into its results.
    const goal = 48 + (this.open ? this.el.body.offsetHeight : 0);
    if (this.open && Math.abs(this.hgt.vel) <= 0.5 && this.hgt.v > 48.5) Object.assign(this.hgt, { v: goal, vel: 0 });
    else if (step(this.hgt, goal, goal > this.hgt.v ? 9.149 : 8.761, 1, dt, 0.05)) m = true;
    if (stepLight(this.light, this.held, dt)) m = true;
    if (stepChoice(this.fl, dt)) m = true;
    return m;
  }

  place() {
    const H = Math.max(40.8, this.hgt.v);
    const { host, root } = this.el;
    host.style.height = `${H.toFixed(2)}px`;
    root.toggleAttribute("data-open", H > 49);
    const r = this.stage.rectOf(host);
    const w = r.w;
    const cx = r.x + w / 2;
    const cy = r.y + 24;
    const t = clamp(this.b.v, 0, 1.2);
    const P = this.n * 56 * t;
    // While the droplets are out, the body's end recedes; once open, the body is the whole field.
    this.g = { cx: cx - P / 2, cy: r.y + H / 2, hx: w / 2 - P / 2, hy: H / 2, w, h: H, r: H > 49 ? 24 : H / 2 - 0.5 };
    const X = (i) => w / 2 - 24 - (this.n - 1 - i) * 56;
    this.dg = this.drops.map((d, i) => {
      const k = Math.min(d.s.v, 1.06);
      const icon =
        d.el.firstElementChild instanceof SVGElement || d.el.firstElementChild instanceof HTMLElement ? d.el.firstElementChild : null;
      if (i >= this.n || k <= 0.001) {
        d.el.style.opacity = "0";
        d.el.style.pointerEvents = "none";
        return null;
      }
      const size = lerp(0.35, 1, smooth(0, Math.min(1, 0.55 + 0.05 * i), k));
      const x = lerp(lerp(X(0), X(i), 0.5), X(i), k);
      const f = clamp((k - 0.7) / 0.29);
      d.el.style.opacity = "";
      d.el.style.pointerEvents = "";
      d.el.style.translate = `${(x - X(i)).toFixed(2)}px 0`;
      d.el.style.scale = size.toFixed(3);
      if (icon) {
        icon.style.opacity = f.toFixed(3);
        icon.style.scale = (0.4 + 0.6 * f).toFixed(3);
        icon.style.filter = `blur(${((1 - f) * 7).toFixed(2)}px)`;
      }
      return {
        cx: cx + x,
        cy,
        hx: 24 * size,
        hy: 24 * size,
        k: 48 * 0.26 * smooth(0, 0.15, k) * (1 - smooth(0.8, 1, k)) * (1 - 0.6 * this.closing),
      };
    });
  }

  shapes(list) {
    const g = this.g;
    if (!g) return;
    const look = {
      tint: this.stage.tint(0.74),
      frost: 3.5,
      sat: 2,
      shine: 0.41,
      bend: 17.6,
      bevel: 20.16,
      disp: 0.12,
      mag: 0,
      shadow: 0.7,
    };
    list.push(
      this.stage.prim(g, { group: this.group, r: g.r, ...look, light: lightVec(this.light, g), flash: choiceVec(this.fl, g, this.flH) }),
    );
    for (const d of this.dg) if (d) list.push(this.stage.prim(d, { group: this.group, k: Math.max(d.k, 1e-3), r: d.hy, ...look }));
  }
}

// A search field (`[data-slot=glass-search]`, its parts marked `data-glass-<name>`): options empty (no text),
// layered (a layer chosen), open (results shown) and layers (how many droplets it has). What it finds is Rust's.
define("search", (stage, root, options) => {
  const find = (name) => root.querySelector(`[data-glass-${name}]`);
  const part = new SearchPart(stage, { root, host: find("host"), row: find("row"), body: find("body"), drops: find("drops"), input: root.querySelector("input") });
  let layers = -1;
  const apply = (o) => {
    part.empty = o.empty !== false;
    part.layered = o.layered === true;
    part.open = o.open === true;
    // The droplets follow the layers.
    if (o.layers !== layers) {
      layers = o.layers;
      part.resize();
    } else part.arm();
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
