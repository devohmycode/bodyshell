// A small glass badge whose word flows through the lens, looping leftwards with a dot between each pass.
// It lies in what the stage shows (not over it): under its glass, the badge colour over the picture, then
// the word. Pointing at its parent speeds the word up. Values from the liquid-glass kit (glass-badge.tsx).

/**
 * @typedef {object} BadgeLook
 * @property {string} text
 * @property {string} color
 * @property {string} ink
 * @property {string} dot
 * @property {number} tint
 * @property {number} speed
 */

class BadgePart {
  stage;
  element;
  look = { text: "", color: "hsl(var(--accent))", ink: "hsl(var(--accent-fg))", dot: "hsl(var(--accent-fg))", tint: 0.82, speed: 0.4 };
  group;
  offset = 0;
  rate = 1;
  hovered = false;
  light = light();
  held = false;
  font = "600 12px system-ui, sans-serif";
  r = { x: 0, y: 0, w: 1, h: 1 };
  g = { cx: 0, cy: 0, hx: 1, hy: 1 };
  off;

  constructor(stage, element) {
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
    for (const type of ["pointerup", "pointercancel", "pointerleave"]) {
      host.on(type, () => {
        this.held = false;
        ask();
      });
    }
  }

  dispose() {
    this.off();
  }

  resize() {
    const host = this.stage.host;
    if (host) this.font = `600 12px ${getComputedStyle(host).fontFamily}`;
  }

  step(dt) {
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

  place() {
    this.r = this.stage.rectOf(this.element);
    const g = this.g;
    g.cx = this.r.x + this.r.w / 2;
    g.cy = this.r.y + this.r.h / 2;
    g.hx = this.r.w / 2;
    g.hy = this.r.h / 2;
  }

  paint(context) {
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

  shapes(list) {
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

// A badge (`[data-slot=glass-badge]`): options text, color, ink, dot, tint and speed (see BadgeLook).
define("badge", (stage, element, options) => {
  const part = new BadgePart(stage, element);
  const apply = (o) => {
    const ink = o.ink ?? "hsl(var(--accent-fg))";
    part.look = {
      text: o.text ?? "",
      color: o.color ?? "hsl(var(--accent))",
      ink,
      dot: o.dot ?? ink,
      tint: o.tint ?? 0.82,
      speed: o.speed ?? 0.4,
    };
    stage.repaint = true;
    stage.mark();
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
