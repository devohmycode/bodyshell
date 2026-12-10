// A segmented control whose selection travels as a glass lens: at rest the lens is a flat highlight under
// the chosen option, it clears while it travels or is held and frosts back over where it lands. Drag it
// across, click an option or use the arrow keys. Values from the liquid-glass kit (glass-tabs, glass-lens).

/**
 * One option of the control.
 * @typedef {object} GlassTabsOption
 * @property {string} value
 * @property {string} label
 */

/** The lens on its stage, and the track and labels it bends painted under it. */
class TabsPart {
  stage;
  groupElement;
  onPick = () => {};
  sel = 0;
  group;
  x = spring();
  y = spring();
  w = spring();
  h = spring();
  press = spring();
  light = light();
  lit = false;
  fl = flash();
  pid = null;
  held = false;
  dragging = false;
  dragX = 0;
  startX = 0;
  downOpt = -1;
  wasTravel = false;
  hover = -1;
  placed = false;
  rects = [];
  track = { x: 0, y: 0, w: 1, h: 1 };
  font = "600 14px system-ui, sans-serif";
  g = { cx: 0, cy: 0, hx: 1, hy: 1 };
  off;
  offOptions = [];

  constructor(stage, groupElement) {
    this.stage = stage;
    this.groupElement = groupElement;
    this.group = stage.group();
    const { on, off } = listen(groupElement);
    this.off = off;
    on("pointerdown", (e) => {
      const target = e.target instanceof Element ? e.target.closest("[role=radio]") : null;
      const i = this.options().indexOf(target);
      if (e.button !== 0 || this.pid !== null || i < 0) return;
      groupElement.setPointerCapture(e.pointerId);
      const p = stage.toBox(e);
      const l = this.g;
      this.pid = e.pointerId;
      this.held = true;
      this.dragging = false;
      this.startX = p[0];
      this.dragX = p[0];
      this.downOpt = i;
      this.lit = Math.abs(p[0] - l.cx) <= l.hx && Math.abs(p[1] - l.cy) <= l.hy;
      if (this.lit) this.light.liAt = [p[0] - l.cx, p[1] - l.cy];
      ask();
    });
    on("pointermove", (e) => {
      if (this.pid !== e.pointerId) return;
      const p = stage.toBox(e);
      this.dragX = p[0];
      if (!this.dragging && Math.abs(p[0] - this.startX) >= 4) {
        this.dragging = true;
        this.lit = true;
        this.light.liAt = [0, 0];
      }
      ask();
    });
    on("pointerup", (e) => {
      if (this.pid !== e.pointerId) return;
      // A drag chooses the option the lens is nearest to; a click, the option pressed.
      const to = this.dragging ? this.nearest(this.x.v) : this.downOpt;
      this.pid = null;
      this.held = false;
      this.dragging = false;
      if (to !== this.sel) this.select(to, false);
      ask();
    });
    on("pointercancel", (e) => {
      if (this.pid !== e.pointerId) return;
      this.pid = null;
      this.held = false;
      this.dragging = false;
      ask();
    });
    // The keys: arrows choose the previous or next option, wrapping round, and the highlight jumps there.
    on("keydown", (e) => {
      const n = this.options().length;
      const by = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 })[e.key];
      if (!by || n === 0) return;
      e.preventDefault();
      const to = (this.sel + by + n) % n;
      this.select(to, true);
      this.options()[to]?.focus();
    });
    on("click", (e) => {
      // A click from the keyboard (Space or Enter on an option) jumps there.
      if (e.detail !== 0) return;
      const target = e.target instanceof Element ? e.target.closest("[role=radio]") : null;
      const i = this.options().indexOf(target);
      if (i >= 0) this.select(i, true);
    });
    this.bindOptions();
  }

  /** Hovering an option from a mouse darkens its painted label. */
  bindOptions() {
    for (const off of this.offOptions) off();
    this.offOptions.length = 0;
    this.options().forEach((option, i) => {
      const { on, off } = listen(option);
      on("pointerenter", (e) => {
        if (e.pointerType !== "mouse") return;
        this.hover = i;
        this.stage.repaint = true;
        ask();
      });
      on("pointerleave", () => {
        if (this.hover !== i) return;
        this.hover = -1;
        this.stage.repaint = true;
        ask();
      });
      this.offOptions.push(off);
    });
  }

  dispose() {
    this.off();
    for (const off of this.offOptions) off();
    for (const option of this.options()) option.style.color = "";
  }

  options() {
    return Array.from(this.groupElement.querySelectorAll("[role=radio]"));
  }

  nearest(x) {
    let best = 0;
    let distance = Infinity;
    this.rects.forEach((r, i) => {
      const k = Math.abs(r.x + r.w / 2 - x);
      if (k < distance) {
        distance = k;
        best = i;
      }
    });
    return best;
  }

  /** Chooses an option (from the page when `fromPage`); with `jump` the lens is there at once. */
  select(i, jump, fromPage = false) {
    if (i === this.sel && fromPage) return;
    this.sel = i;
    if (jump) this.snap();
    this.stage.repaint = true;
    if (!fromPage) this.onPick(i);
    ask();
  }

  measure() {
    this.rects = this.options().map((option) => this.stage.rectOf(option));
    this.track = this.stage.rectOf(this.groupElement);
  }

  snap() {
    this.measure();
    const r = this.rects[this.sel];
    if (!r) return;
    for (const [s, v] of [
      [this.x, r.x + r.w / 2],
      [this.y, r.y + r.h / 2],
      [this.w, r.w],
      [this.h, r.h],
    ]) {
      s.v = v;
      s.vel = 0;
    }
  }

  resize() {
    this.placed = false;
    const host = this.stage.host;
    if (host) this.font = `600 14px ${getComputedStyle(host).fontFamily}`;
  }

  step(dt) {
    let m = false;
    this.measure();
    const rs = this.rects;
    const first = rs[0];
    const lastRect = rs[rs.length - 1];
    if (!first || !lastRect) return false;
    if (!this.placed) {
      this.snap();
      this.placed = true;
    }
    let tx;
    let ty;
    let tw;
    let th;
    let spr;
    if (this.dragging) {
      // Dragged, the lens follows the finger between the first and last options, and takes the shape of the nearest.
      tx = clamp(this.dragX, first.x + first.w / 2, lastRect.x + lastRect.w / 2);
      const r = rs[this.nearest(tx)] ?? first;
      ty = r.y + r.h / 2;
      tw = r.w;
      th = r.h;
      spr = SPR.drag;
    } else {
      const r = rs[this.sel] ?? first;
      tx = r.x + r.w / 2;
      ty = r.y + r.h / 2;
      tw = r.w;
      th = r.h;
      spr = SPR.slide;
    }
    for (const [s, v] of [
      [this.x, tx],
      [this.y, ty],
      [this.w, tw],
      [this.h, th],
    ]) {
      if (step(s, v, spr[0], spr[1], dt, 0.02)) m = true;
    }
    const travelling = !this.dragging && Math.abs(this.x.v - tx) > 0.06 * tw;
    if (step(this.press, this.held || travelling || this.dragging ? 1 : 0, ...SPR.press, dt, 5e-4)) m = true;
    // Landing, it takes the soft light of a choice at its centre, briefly.
    if (this.wasTravel && !travelling && !this.held && !reduced()) {
      this.fl.level = GLOW.select;
      this.fl.hold = GLOW_BRIEF.hold;
      m = true;
    }
    this.wasTravel = travelling;
    if (stepLight(this.light, this.held && this.lit, dt)) m = true;
    if (stepBriefFlash(this.fl, dt)) m = true;
    if (m) this.stage.repaint = true;
    return m;
  }

  place() {
    const p = clamp(this.press.v, -0.12, 1.15);
    const pc = clamp(this.press.v);
    const g = this.g;
    g.cx = this.x.v;
    g.cy = this.y.v;
    g.hx = (this.w.v / 2) * (1 + 0.12 * p);
    g.hy = (this.h.v / 2) * (1 + 0.35 * p);
    // Over the frosted lens, the label it rests on in the text colour; it fades as the glass clears.
    const near = this.nearest(g.cx);
    const shown = `hsl(var(--fg) / ${((1 - pc) * 100).toFixed(1)}%)`;
    this.options().forEach((option, i) => {
      option.style.color = i === near ? shown : "";
    });
  }

  /** Under the lens: the track and every label, in the text colour where the lens is, so it bends them readable. */
  paint(context) {
    const t = this.track;
    const g = this.g;
    const text = this.stage.color("hsl(var(--fg))");
    const dim = this.stage.color("hsl(var(--muted))").css;
    context.save();
    context.globalAlpha = 0.05;
    context.fillStyle = text.css;
    context.beginPath();
    context.roundRect(t.x, t.y, t.w, t.h, t.h / 2);
    context.fill();
    context.restore();
    context.font = this.font;
    context.textAlign = "center";
    context.textBaseline = "middle";
    const options = this.options();
    const label = (option, r) => {
      if (r) context.fillText(option.textContent?.trim() ?? "", r.x + r.w / 2, r.y + r.h / 2 + 0.5);
    };
    options.forEach((option, i) => {
      context.fillStyle = i === this.hover ? text.css : dim;
      label(option, this.rects[i]);
    });
    context.save();
    context.beginPath();
    context.roundRect(g.cx - g.hx, g.cy - g.hy, g.hx * 2, g.hy * 2, g.hy);
    context.clip();
    context.fillStyle = text.css;
    options.forEach((option, i) => label(option, this.rects[i]));
    context.restore();
  }

  shapes(list) {
    const pc = clamp(this.press.v);
    const g = this.g;
    const u = this.h.v / 80;
    const trackH = this.track.h;
    list.push(
      this.stage.prim(g, {
        group: this.group,
        r: Math.min(g.hx, g.hy),
        bevel: lerp(33.6, 55.8, pc) * u,
        bend: lerp(6, 37, pc) * 0.9 * lerp(0.06, 1, pc) * u,
        mag: 0.12 * pc,
        disp: 0.12 * pc,
        frost: 0,
        tint: this.stage.tint(1.34 * (1 - pc)),
        shadow: pc,
        light: [
          g.cx + this.light.liAt[0],
          g.cy + this.light.liAt[1],
          clamp(LIGHT.size * 2 * Math.max(g.hx, g.hy), LIGHT.sizeMin, LIGHT.sizeMax),
          LIGHT.strength * Math.max(0, this.light.li.v),
        ],
        flash: [g.cx, g.cy, trackH * (GLOW.selectReach + GLOW.selectSpread * clamp(this.fl.spread.v)), (this.fl.glow.v > 0.004 ? this.fl.glow.v : 0) * GLOW.amount],
      }),
    );
  }
}

// Tabs (`[data-slot=glass-tabs]`, a radiogroup of buttons): option index, the chosen option. A pick (a click,
// a drag, the arrows) goes back to Rust as the option's index.
define("tabs", (stage, element, options, id) => {
  const part = new TabsPart(stage, element);
  part.sel = options.index ?? 0;
  part.onPick = (index) => tell(id, index);
  const remove = stage.add(part);
  return {
    set(o) {
      part.bindOptions();
      part.select(o.index ?? 0, false, true);
      stage.repaint = true;
      stage.mark();
    },
    dispose() {
      remove();
      part.dispose();
    },
  };
});
